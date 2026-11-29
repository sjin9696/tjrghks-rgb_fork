// 순수 브라우저 내장 DecompressionStream 기반 무의존성 Takeout ZIP 추출기
// 외부 라이브러리(jszip 등) 없이 Vercel 빌드 호환

export interface ExtractedTakeoutResult {
  items: unknown[];
  watchCount: number;
  searchCount: number;
  matchedFiles: string[];
}

interface ZipEntry {
  fileName: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

function findEndOfCentralDirectory(bytes: Uint8Array): number {
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      return i;
    }
  }
  return -1;
}

function parseCentralDirectory(buffer: ArrayBuffer): ZipEntry[] {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const eocdOffset = findEndOfCentralDirectory(bytes);
  if (eocdOffset === -1) {
    throw new Error("올바른 ZIP 파일 형식이 아닙니다.");
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let offset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder("utf-8");
  const entries: ZipEntry[] = [];

  for (let i = 0; i < totalEntries; i++) {
    if (offset + 46 > bytes.length) break;
    const sig = view.getUint32(offset, true);
    if (sig !== 0x02014b50) break;

    const compressionMethod = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const uncompressedSize = view.getUint32(offset + 24, true);
    const fileNameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);

    const nameBytes = bytes.subarray(offset + 46, offset + 46 + fileNameLen);
    const fileName = decoder.decode(nameBytes);

    entries.push({
      fileName,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });

    offset += 46 + fileNameLen + extraLen + commentLen;
  }

  return entries;
}

async function extractEntryText(buffer: ArrayBuffer, entry: ZipEntry): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const lh = entry.localHeaderOffset;

  if (view.getUint32(lh, true) !== 0x04034b50) {
    throw new Error(`ZIP 엔트리 헤더를 읽을 수 없습니다: ${entry.fileName}`);
  }

  const nameLen = view.getUint16(lh + 26, true);
  const extraLen = view.getUint16(lh + 28, true);
  const dataStart = lh + 30 + nameLen + extraLen;
  const compressedSlice = bytes.subarray(dataStart, dataStart + entry.compressedSize);

  if (entry.compressionMethod === 0) {
    return new TextDecoder("utf-8").decode(compressedSlice);
  }

  if (entry.compressionMethod === 8) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("현재 브라우저는 ZIP 압축 해제를 지원하지 않습니다. Chrome 또는 최신 브라우저를 이용해 주세요.");
    }
    const ds = new DecompressionStream("deflate-raw");
    const stream = new Blob([compressedSlice]).stream().pipeThrough(ds);
    return await new Response(stream).text();
  }

  throw new Error(`지원하지 않는 압축 방식(${entry.compressionMethod})입니다.`);
}

export async function extractTakeoutFromFile(file: File): Promise<ExtractedTakeoutResult> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith(".json")) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) {
      throw new Error("YouTube 기록 JSON 배열 형식이 아닙니다.");
    }
    return {
      items: parsed,
      watchCount: parsed.length,
      searchCount: 0,
      matchedFiles: [file.name],
    };
  }

  if (!lowerName.endsWith(".zip")) {
    throw new Error("Takeout .zip 또는 .json 파일을 올려주세요.");
  }

  const buffer = await file.arrayBuffer();
  const entries = parseCentralDirectory(buffer);

  const watchEntry = entries.find((e) => {
    const p = e.fileName.toLowerCase();
    return p.endsWith("/watch-history.json") || p === "watch-history.json";
  });

  const searchEntry = entries.find((e) => {
    const p = e.fileName.toLowerCase();
    return p.endsWith("/search-history.json") || p === "search-history.json";
  });

  if (!watchEntry && !searchEntry) {
    const hasHtml = entries.some((e) => e.fileName.toLowerCase().endsWith("watch-history.html"));
    if (hasHtml) {
      throw new Error(
        "ZIP 안에 HTML 형식(watch-history.html)만 들어있어요. Google Takeout에서 형식을 'JSON'으로 선택해 다시 내보내 주세요."
      );
    }
    throw new Error("ZIP 안에서 watch-history.json 파일을 찾지 못했습니다.");
  }

  const merged: unknown[] = [];
  const matchedFiles: string[] = [];
  let watchCount = 0;
  let searchCount = 0;

  if (watchEntry) {
    const text = await extractEntryText(buffer, watchEntry);
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      merged.push(...parsed);
      watchCount = parsed.length;
      matchedFiles.push(watchEntry.fileName.split("/").pop() || "watch-history.json");
    }
  }

  if (searchEntry) {
    const text = await extractEntryText(buffer, searchEntry);
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      merged.push(...parsed);
      searchCount = parsed.length;
      matchedFiles.push(searchEntry.fileName.split("/").pop() || "search-history.json");
    }
  }

  return {
    items: merged,
    watchCount,
    searchCount,
    matchedFiles,
  };
}
