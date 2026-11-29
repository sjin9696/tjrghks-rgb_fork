import { SurveyScores } from "@/components/YoutubeMbtiSurvey";
import { FactCheckResult } from "@/utils/youtubeAnalyzer";

export interface ReceiptImageInput {
  persona: {
    code: string;
    emoji: string;
    name: string;
    oneLiner: string;
    tags: string[];
  };
  activeScores: SurveyScores;
  surveyScores: SurveyScores;
  factCheck: FactCheckResult | null;
  twist: { isMatch: boolean; text: string } | null;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawDashedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number
) {
  ctx.save();
  ctx.strokeStyle = "#A3A3A3";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

export async function downloadReceiptPng(input: ReceiptImageInput): Promise<void> {
  const W = 1080;
  const H = 1560;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D 컨텍스트를 생성할 수 없습니다.");

  const sans = '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
  const mono = '"JetBrains Mono", "SFMono-Regular", Consolas, monospace';

  // 외곽 배경 (오프화이트)
  ctx.fillStyle = "#F5F5F5";
  ctx.fillRect(0, 0, W, H);

  // 영수증 그림자 & 본체
  const cardX = 64;
  const cardY = 64;
  const cardW = W - 128;
  const cardH = H - 128;

  ctx.fillStyle = "#111111";
  ctx.fillRect(cardX + 12, cardY + 12, cardW, cardH);

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(cardX, cardY, cardW, cardH);

  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 4;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  const innerX = cardX + 56;
  const innerW = cardW - 112;
  let y = cardY + 68;

  // 상단 헤더 바
  ctx.fillStyle = "#111111";
  ctx.fillRect(innerX, y - 22, 28, 28);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 18px ${mono}`;
  ctx.fillText("U", innerX + 8, y - 1);

  ctx.fillStyle = "#111111";
  ctx.font = `900 22px ${mono}`;
  ctx.fillText("UNBELIEVABLE · YOUTUBE RECEIPT", innerX + 40, y);

  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
  ctx.fillStyle = "#737373";
  ctx.font = `700 20px ${mono}`;
  const dateW = ctx.measureText(dateStr).width;
  ctx.fillText(dateStr, innerX + innerW - dateW, y);

  y += 28;
  ctx.fillStyle = "#111111";
  ctx.fillRect(innerX, y, innerW, 3);

  // 유형 뱃지 + 레드 스탬프
  y += 56;
  const badgeText = `TYPE : ${input.persona.code}`;
  ctx.fillStyle = "#111111";
  ctx.fillRect(innerX, y - 30, 188, 40);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 22px ${mono}`;
  ctx.fillText(badgeText, innerX + 18, y - 3);

  const modeText = input.factCheck ? "INTEGRATED DATA" : "SURVEY REPORT";
  ctx.strokeStyle = "#DC2626";
  ctx.lineWidth = 3;
  ctx.strokeRect(innerX + 202, y - 30, 232, 40);
  ctx.fillStyle = "#DC2626";
  ctx.font = `900 20px ${mono}`;
  ctx.fillText(modeText, innerX + 220, y - 3);

  // 캐릭터 제목 & 한줄평
  y += 76;
  ctx.fillStyle = "#111111";
  ctx.font = `900 48px ${sans}`;
  const titleLines = wrapLines(ctx, `${input.persona.emoji} ${input.persona.name}`, innerW);
  for (const line of titleLines) {
    ctx.fillText(line, innerX, y);
    y += 58;
  }

  y += 6;
  ctx.fillStyle = "#404040";
  ctx.font = `600 25px ${sans}`;
  const oneLines = wrapLines(ctx, input.persona.oneLiner, innerW);
  for (const line of oneLines) {
    ctx.fillText(line, innerX, y);
    y += 36;
  }

  y += 10;
  ctx.fillStyle = "#737373";
  ctx.font = `700 20px ${mono}`;
  ctx.fillText(input.persona.tags.join(" · "), innerX, y);

  // 반전 배너 (있을 경우)
  if (input.twist) {
    y += 36;
    ctx.fillStyle = input.twist.isMatch ? "#F5F5F5" : "#FEF2F2";
    ctx.fillRect(innerX, y, innerW, 110);
    ctx.strokeStyle = input.twist.isMatch ? "#111111" : "#DC2626";
    ctx.lineWidth = 2;
    ctx.strokeRect(innerX, y, innerW, 110);

    ctx.fillStyle = input.twist.isMatch ? "#111111" : "#DC2626";
    ctx.font = `900 20px ${mono}`;
    ctx.fillText(input.twist.isMatch ? "[메타인지 적중]" : "[설문 vs 실제 반전!]", innerX + 22, y + 34);

    ctx.fillStyle = "#171717";
    ctx.font = `600 22px ${sans}`;
    const twistLines = wrapLines(ctx, input.twist.text, innerW - 44);
    twistLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, innerX + 22, y + 68 + idx * 30);
    });
    y += 126;
  } else {
    y += 28;
  }

  drawDashedLine(ctx, innerX, innerX + innerW, y);
  y += 46;

  // 3축 지표 (실제 데이터 있으면 설문 vs 실제 나란히, 없으면 스펙트럼)
  ctx.fillStyle = "#DC2626";
  ctx.font = `900 18px ${mono}`;
  ctx.fillText(
    input.factCheck ? "SURVEY VS ACTUAL · 3-AXIS FACT CHECK" : "3-AXIS SPECTRUM",
    innerX,
    y
  );
  y += 38;

  const axes: Array<{ key: keyof SurveyScores; label: string; left: string; right: string }> = [
    { key: "concentration", label: "취향 편식도", left: "골고루 탐험", right: "한 우물 몰입" },
    { key: "depth", label: "시청 호흡", left: "짧고 빠르게", right: "길고 깊게" },
    { key: "intent", label: "시청 주도권", left: "추천 흐름대로", right: "직접 찾아서" },
  ];

  for (const ax of axes) {
    const surveyVal = Math.round(input.surveyScores[ax.key]);
    const actualVal = Math.round(input.activeScores[ax.key]);

    ctx.fillStyle = "#111111";
    ctx.font = `800 24px ${sans}`;
    ctx.fillText(ax.label, innerX, y);

    const scoreLabel = input.factCheck
      ? `설문 ${surveyVal}  /  실제 ${actualVal}`
      : `${actualVal} / 100`;
    ctx.fillStyle = input.factCheck ? "#DC2626" : "#111111";
    ctx.font = `800 22px ${mono}`;
    const sw = ctx.measureText(scoreLabel).width;
    ctx.fillText(scoreLabel, innerX + innerW - sw, y);

    y += 18;
    if (input.factCheck) {
      // 설문 바 (회색)
      ctx.fillStyle = "#E5E5E5";
      ctx.fillRect(innerX, y, innerW, 12);
      ctx.fillStyle = "#737373";
      ctx.fillRect(innerX, y, Math.max(12, (innerW * surveyVal) / 100), 12);

      y += 16;
      // 실제 바 (검정)
      ctx.fillStyle = "#E5E5E5";
      ctx.fillRect(innerX, y, innerW, 14);
      ctx.fillStyle = "#111111";
      ctx.fillRect(innerX, y, Math.max(12, (innerW * actualVal) / 100), 14);
      y += 42;
    } else {
      ctx.fillStyle = "#E5E5E5";
      ctx.fillRect(innerX, y, innerW, 16);
      ctx.fillStyle = "#111111";
      ctx.fillRect(innerX, y, Math.max(12, (innerW * actualVal) / 100), 16);
      y += 28;
      ctx.fillStyle = "#737373";
      ctx.font = `700 18px ${sans}`;
      ctx.fillText(ax.left, innerX, y + 10);
      const rw = ctx.measureText(ax.right).width;
      ctx.fillText(ax.right, innerX + innerW - rw, y + 10);
      y += 38;
    }
  }

  drawDashedLine(ctx, innerX, innerX + innerW, y);
  y += 44;

  // 하이라이트 요약 (실제 데이터 연결 시)
  if (input.factCheck) {
    const colW = (innerW - 36) / 2;
    ctx.fillStyle = "#737373";
    ctx.font = `800 18px ${mono}`;
    ctx.fillText("TOP CHANNELS", innerX, y);
    ctx.fillText("TOP INTERESTS", innerX + colW + 36, y);

    y += 32;
    const channels = input.factCheck.highlights.topChannels.slice(0, 3);
    const interests = input.factCheck.highlights.topInterests.slice(0, 3);

    for (let i = 0; i < 3; i++) {
      const ch = channels[i];
      if (ch) {
        ctx.fillStyle = "#111111";
        ctx.font = `700 22px ${sans}`;
        const name = ch.name.length > 12 ? `${ch.name.slice(0, 12)}…` : ch.name;
        ctx.fillText(`0${i + 1} ${name}`, innerX, y + i * 38);
      }

      const intr = interests[i];
      if (intr) {
        ctx.fillStyle = "#111111";
        ctx.font = `700 22px ${sans}`;
        ctx.fillText(intr.name, innerX + colW + 36, y + i * 38);
        ctx.fillStyle = "#DC2626";
        ctx.font = `800 20px ${mono}`;
        const pw = ctx.measureText(intr.pct).width;
        ctx.fillText(intr.pct, innerX + innerW - pw, y + i * 38);
      }
    }
    y += 126;
  }

  // 하단 시그니처 문구 & 바코드 푸터
  const footerY = cardY + cardH - 132;
  ctx.fillStyle = "#111111";
  ctx.fillRect(innerX, footerY, innerW, 2);

  ctx.fillStyle = "#404040";
  ctx.font = `600 21px ${sans}`;
  ctx.fillText(
    '"유튜브 기록은 아무도 안 볼 때 내가 시간을 쓴 가장 솔직한 일기장이다."',
    innerX,
    footerY + 44
  );

  // 미니 바코드 장식
  let bx = innerX;
  const barWidths = [4, 2, 6, 3, 2, 5, 2, 4, 6, 2, 3, 5, 2, 4, 2, 6, 3];
  ctx.fillStyle = "#111111";
  for (let i = 0; i < barWidths.length; i++) {
    const bw = barWidths[i];
    if (i % 2 === 0) {
      ctx.fillRect(bx, footerY + 68, bw, 28);
    }
    bx += bw + 4;
  }

  ctx.fillStyle = "#111111";
  ctx.font = `900 20px ${mono}`;
  const urlStr = "unbelievable-hazel.vercel.app";
  const uw = ctx.measureText(urlStr).width;
  ctx.fillText(urlStr, innerX + innerW - uw, footerY + 90);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );
  if (!blob) throw new Error("PNG 이미지 생성에 실패했습니다.");

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `unbelievable-${input.persona.code}-receipt.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
