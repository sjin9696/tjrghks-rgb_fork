export interface Scores {
  concentration: number;
  depth: number;
  intent: number;
}

export interface BreakdownItem {
  topic: string;
  subscription_pct: number;
  consumption_pct: number;
  diff_pct: number;
}

export interface FactCheckResult {
  sourceLabel: string;
  scores: Scores;
  highlights: {
    topChannels: { name: string; count: string }[];
    mostWatchedCreator: { name: string; detail: string };
    topInterests: { name: string; pct: string }[];
  };
  idealVsReal: {
    available: boolean;
    alignmentScore: number | null;
    gapMessage: string;
    breakdown: BreakdownItem[];
  };
  rhythm: {
    available: boolean;
    nightPct: number;
    rewatchPct: number;
    badges: string[];
    searches: { keyword: string; badge: string }[];
  };
}

const TOPIC_KO_MAP: Record<string, string> = {
  Technology: "기술 · IT",
  Entertainment: "예능 · 엔터",
  Gaming: "게임",
  "Video game culture": "게임 문화",
  Finance: "경제 · 재테크",
  Music: "음악 · 아이돌",
  "Pop music": "음악 · 아이돌",
  Sports: "스포츠",
  Knowledge: "지식 · 교양",
  "Lifestyle (sociology)": "라이프스타일",
  Food: "음식 · 먹방",
  Film: "영화 · 리뷰",
  Society: "정치 · 시사",
  Politics: "정치 · 시사",
};

function extractTopics(urls: string[] = []): string[] {
  const out: string[] = [];
  for (const u of urls) {
    if (typeof u === "string" && u.includes("/")) {
      const slug = u.replace(/\/+$/, "").split("/").pop()?.replace(/_/g, " ").trim();
      if (slug) out.push(TOPIC_KO_MAP[slug] || slug);
    }
  }
  return out;
}

function calcConcentrationFromDist(dist: Record<string, number>): number {
  const vals = Object.values(dist).filter((v) => v > 0);
  if (vals.length <= 1) return vals.length === 1 ? 85 : 50;
  const total = vals.reduce((a, b) => a + b, 0);
  const hhi = vals.reduce((a, v) => a + Math.pow(v / total, 2), 0);
  const norm = (hhi - 1 / vals.length) / (1 - 1 / vals.length);
  return Math.max(10, Math.min(95, Math.round(norm * 100)));
}

export function analyzeOAuthData(subscriptions: any[], likedVideos: any[]): FactCheckResult {
  const subTopics: Record<string, number> = {};
  const conTopics: Record<string, number> = {};
  const chCounts: Record<string, number> = {};
  let shortsCount = 0;

  for (const sub of subscriptions) {
    const ch = sub?.snippet?.title;
    if (ch) chCounts[ch] = (chCounts[ch] || 0) + 1;
    for (const t of extractTopics(sub?.topic_categories)) {
      subTopics[t] = (subTopics[t] || 0) + 1;
    }
  }

  for (const vid of likedVideos) {
    const ch = vid?.snippet?.channelTitle;
    if (ch) chCounts[ch] = (chCounts[ch] || 0) + 2;
    if (vid?.is_short) shortsCount++;
    for (const t of extractTopics(vid?.topic_categories)) {
      conTopics[t] = (conTopics[t] || 0) + 1;
    }
  }

  const totalLikes = likedVideos.length;
  const depth = totalLikes > 0 ? Math.round((1 - shortsCount / totalLikes) * 100) : 50;
  const concentration = calcConcentrationFromDist(chCounts);
  const intent = Math.max(
    15,
    Math.min(90, Math.round((subscriptions.length / Math.max(subscriptions.length + totalLikes, 1)) * 100))
  );

  const sortedCh = Object.entries(chCounts).sort((a, b) => b[1] - a[1]);
  const topChannels = sortedCh.slice(0, 3).map(([name, cnt]) => ({ name, count: `${cnt}점` }));
  const topCreator = sortedCh[0];

  const allTopics = Array.from(new Set([...Object.keys(subTopics), ...Object.keys(conTopics)]));
  const subTotal = Math.max(Object.values(subTopics).reduce((a, b) => a + b, 0), 1);
  const conTotal = Math.max(Object.values(conTopics).reduce((a, b) => a + b, 0), 1);

  const breakdown: BreakdownItem[] = allTopics
    .map((topic) => {
      const subPct = Math.round(((subTopics[topic] || 0) / subTotal) * 1000) / 10;
      const conPct = Math.round(((conTopics[topic] || 0) / conTotal) * 1000) / 10;
      return {
        topic,
        subscription_pct: subPct,
        consumption_pct: conPct,
        diff_pct: Math.round((conPct - subPct) * 10) / 10,
      };
    })
    .sort((a, b) => b.subscription_pct + b.consumption_pct - (a.subscription_pct + a.consumption_pct))
    .slice(0, 5);

  let alignmentScore: number | null = null;
  let gapMessage = "구독과 좋아요 데이터가 모이면 분야별 비교를 볼 수 있어요.";
  if (Object.keys(subTopics).length > 0 && Object.keys(conTopics).length > 0) {
    const dot = allTopics.reduce((acc, k) => acc + (subTopics[k] || 0) * (conTopics[k] || 0), 0);
    const normA = Math.sqrt(Object.values(subTopics).reduce((a, v) => a + v * v, 0));
    const normB = Math.sqrt(Object.values(conTopics).reduce((a, v) => a + v * v, 0));
    alignmentScore = normA > 0 && normB > 0 ? Math.round((dot / (normA * normB)) * 1000) / 10 : 0;

    const idealTop = Object.entries(subTopics).sort((a, b) => b[1] - a[1])[0][0];
    const realTop = Object.entries(conTopics).sort((a, b) => b[1] - a[1])[0][0];
    gapMessage =
      idealTop !== realTop
        ? `구독(이상)은 '${idealTop}' 비중이 가장 높은데, 실제 좋아요(현실)는 '${realTop}'에 가장 많이 가고 있어요!`
        : `구독과 좋아요 모두 '${realTop}' 중심! 이상과 현실이 일치하는 일편단심형이에요.`;
  }

  return {
    sourceLabel: `Google 구독 ${subscriptions.length}개 · 좋아요 ${totalLikes}개 분석`,
    scores: { concentration, depth, intent },
    highlights: {
      topChannels: topChannels.length > 0 ? topChannels : [{ name: "채널 정보 없음", count: "-" }],
      mostWatchedCreator: topCreator
        ? { name: topCreator[0], detail: "구독 및 최근 좋아요 반응이 가장 많이 모인 채널이에요." }
        : { name: "집계 불가", detail: "구독/좋아요 데이터가 부족해요." },
      topInterests: [...breakdown].sort((a, b) => b.consumption_pct - a.consumption_pct).slice(0, 3).map((b) => ({ name: b.topic, pct: `${b.consumption_pct}%` })),
    },
    idealVsReal: {
      available: breakdown.length > 0,
      alignmentScore,
      gapMessage,
      breakdown,
    },
    rhythm: {
      available: false,
      nightPct: 0,
      rewatchPct: 0,
      badges: [],
      searches: [],
    },
  };
}

export function analyzeTakeoutJsonClient(items: any[], filename: string): FactCheckResult {
  let watchCount = 0;
  let searchCount = 0;
  let shortsCount = 0;
  let nightCount = 0;
  let timedCount = 0;
  const chCounts: Record<string, number> = {};
  const seenUrls = new Set<string>();
  let rewatchHits = 0;
  const searchWords: Record<string, number> = {};

  for (const item of items) {
    const title = item?.title || "";
    const url = item?.titleUrl || "";
    if (title.startsWith("Searched for ") || title.includes("검색:")) {
      searchCount++;
      const q = title.replace(/^Searched for\s+/i, "").trim();
      if (q) searchWords[q] = (searchWords[q] || 0) + 1;
      continue;
    }
    watchCount++;
    if (url.includes("/shorts/")) shortsCount++;
    if (url) {
      if (seenUrls.has(url)) rewatchHits++;
      else seenUrls.add(url);
    }
    const ch = item?.subtitles?.[0]?.name;
    if (ch) chCounts[ch] = (chCounts[ch] || 0) + 1;

    if (item?.time) {
      const dt = new Date(item.time);
      if (!Number.isNaN(dt.getTime())) {
        timedCount++;
        if (dt.getHours() >= 0 && dt.getHours() < 6) nightCount++;
      }
    }
  }

  const concentration = calcConcentrationFromDist(chCounts);
  const depth = watchCount > 0 ? Math.round((1 - shortsCount / watchCount) * 100) : 50;
  const intent =
    watchCount + searchCount > 0
      ? Math.max(15, Math.min(95, Math.round((searchCount / (watchCount + searchCount)) * 220)))
      : 40;

  const sortedCh = Object.entries(chCounts).sort((a, b) => b[1] - a[1]);
  const topCreator = sortedCh[0];
  const topCreatorPct = topCreator && watchCount > 0 ? Math.round((topCreator[1] / watchCount) * 1000) / 10 : 0;
  const nightPct = timedCount > 0 ? Math.round((nightCount / timedCount) * 1000) / 10 : 0;
  const rewatchPct = watchCount > 0 ? Math.round((rewatchHits / watchCount) * 1000) / 10 : 0;

  const badges: string[] = [];
  if (nightPct >= 30) badges.push("🌙 새벽 감성 올빼미");

  return {
    sourceLabel: `${filename} (${items.length.toLocaleString()}건 브라우저 내 즉시 분석)`,
    scores: { concentration, depth, intent },
    highlights: {
      topChannels: sortedCh.slice(0, 3).map(([name, cnt]) => ({ name, count: `${cnt}회` })),
      mostWatchedCreator: topCreator
        ? { name: topCreator[0], detail: `전체 시청 ${watchCount.toLocaleString()}건 중 ${topCreator[1]}편(${topCreatorPct}%)을 시청했어요.` }
        : { name: "집계 불가", detail: "채널 정보가 포함된 JSON을 올려주세요." },
      topInterests: [
        { name: "일반 · 롱폼", pct: `${depth}%` },
        { name: "쇼츠 · 숏폼", pct: `${100 - depth}%` },
        { name: "직접 검색 비중", pct: `${Math.round((searchCount / Math.max(watchCount + searchCount, 1)) * 100)}%` },
      ],
    },
    idealVsReal: { available: false, alignmentScore: null, gapMessage: "", breakdown: [] },
    rhythm: {
      available: true,
      nightPct,
      rewatchPct,
      badges,
      searches: Object.entries(searchWords)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([keyword]) => ({ keyword, badge: "TOP" })),
    },
  };
}
