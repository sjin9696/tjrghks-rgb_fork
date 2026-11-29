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
  summaryTakeaway: {
    whatAnalyzed: string;
    soWhat: string;
    nextAction: string;
  };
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
    hourlyCounts?: number[];
    searches: { keyword: string; count?: number; badge: string }[];
  };
  comments?: {
    total: number;
    avgLength: number;
    toneLabel: string;
    topKeywords: string[];
    samples: string[];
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

export function analyzeOAuthData(
  subscriptions: any[],
  likedVideos: any[],
  playlists: any[] = [],
  playlistVideos: any[] = []
): FactCheckResult {
  const subTopics: Record<string, number> = {};
  const conTopics: Record<string, number> = {};
  const chStats: Record<string, { sub: boolean; likes: number }> = {};
  const chWeight: Record<string, number> = {};
  let shortsCount = 0;

  for (const sub of subscriptions) {
    const ch = sub?.snippet?.title;
    if (ch) {
      if (!chStats[ch]) chStats[ch] = { sub: false, likes: 0 };
      chStats[ch].sub = true;
      chWeight[ch] = (chWeight[ch] || 0) + 1;
    }
    for (const t of extractTopics(sub?.topic_categories)) {
      subTopics[t] = (subTopics[t] || 0) + 1;
    }
  }

  const combinedReactions = [...likedVideos, ...playlistVideos];
  for (const vid of combinedReactions) {
    const ch = vid?.snippet?.channelTitle;
    if (ch) {
      if (!chStats[ch]) chStats[ch] = { sub: false, likes: 0 };
      chStats[ch].likes += 1;
      chWeight[ch] = (chWeight[ch] || 0) + 2;
    }
    if (vid?.is_short) shortsCount++;
    for (const t of extractTopics(vid?.topic_categories)) {
      conTopics[t] = (conTopics[t] || 0) + 1;
    }
  }

  const totalLikes = likedVideos.length;
  const totalReactions = combinedReactions.length;
  const depth = totalReactions > 0 ? Math.round((1 - shortsCount / totalReactions) * 100) : 50;
  const concentration = calcConcentrationFromDist(chWeight);
  const intent = Math.max(
    15,
    Math.min(90, Math.round(((subscriptions.length + playlists.length * 2) / Math.max(subscriptions.length + totalReactions, 1)) * 100))
  );

  // 모호한 'N점' 대신 직관적인 '좋아요 N개 · 구독중' 표기
  const sortedCh = Object.entries(chStats).sort(
    (a, b) => (b[1].likes * 2 + (b[1].sub ? 1 : 0)) - (a[1].likes * 2 + (a[1].sub ? 1 : 0))
  );
  const topChannels = sortedCh.slice(0, 3).map(([name, st]) => {
    const label = st.sub && st.likes > 0
      ? `좋아요 ${st.likes}개 · 구독중`
      : st.likes > 0
      ? `좋아요 ${st.likes}개`
      : "구독중";
    return { name, count: label };
  });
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

  const sortedInterests = [...breakdown].sort((a, b) => b.consumption_pct - a.consumption_pct);

  let alignmentScore: number | null = null;
  let gapMessage = "구독과 좋아요 데이터가 모이면 분야별 비교를 볼 수 있어요.";
  let soWhat = "최근 좋아요를 누른 영상들의 주제를 바탕으로 현재 알고리즘 방향을 분석했어요.";
  let nextAction = "평소 보고 싶던 분야의 영상 2~3개에 좋아요를 눌러두면 내일 홈 피드가 빠르게 달라집니다.";

  if (Object.keys(subTopics).length > 0 && Object.keys(conTopics).length > 0) {
    const dot = allTopics.reduce((acc, k) => acc + (subTopics[k] || 0) * (conTopics[k] || 0), 0);
    const normA = Math.sqrt(Object.values(subTopics).reduce((a, v) => a + v * v, 0));
    const normB = Math.sqrt(Object.values(conTopics).reduce((a, v) => a + v * v, 0));
    alignmentScore = normA > 0 && normB > 0 ? Math.round((dot / (normA * normB)) * 1000) / 10 : 0;

    const idealTop = Object.entries(subTopics).sort((a, b) => b[1] - a[1])[0][0];
    const realTop = Object.entries(conTopics).sort((a, b) => b[1] - a[1])[0][0];
    const dormantTopic = [...breakdown].sort((a, b) => a.diff_pct - b.diff_pct)[0];
    const surgeTopic = [...breakdown].sort((a, b) => b.diff_pct - a.diff_pct)[0];

    gapMessage =
      idealTop !== realTop
        ? `구독(이상)은 '${idealTop}' 비중이 가장 높은데, 실제 좋아요(현실)는 '${realTop}'에 가장 많이 가고 있어요.`
        : `구독과 좋아요 모두 '${realTop}' 중심이에요.`;

    if (idealTop !== realTop || (alignmentScore !== null && alignmentScore < 75)) {
      soWhat = `유튜브 알고리즘은 구독 목록보다 실제 반응(좋아요)을 따라갑니다. 구독은 '${idealTop}' 위주로 해두었지만 최근 손이 간 분야는 '${realTop}'(${surgeTopic ? `+${surgeTopic.diff_pct}%p` : ""})이라, 지금 내 홈 피드는 이쪽 콘텐츠로 채워지고 있을 가능성이 큽니다.`;
      nextAction = dormantTopic && dormantTopic.diff_pct < -3
        ? `구독만 해두고 최근 손이 안 가는 '${dormantTopic.topic}' 채널을 가볍게 정리하거나, 다시 보고 싶은 주제 영상 2개에 좋아요를 눌러 피드를 환기해 보세요.`
        : `현재 쏠림이 큰 '${realTop}' 외에 평소 관심 있던 분야 영상 1~2개만 끝까지 보고 좋아요를 누르면 피드 균형이 맞춰집니다.`;
    } else {
      soWhat = `구독해 둔 분야와 실제로 좋아요를 누른 분야가 ${alignmentScore}% 수준으로 잘 맞아요. 지금 내 알고리즘은 내가 원하던 관심사('${realTop}') 그대로 안정적으로 굴러가고 있습니다.`;
      nextAction = `이미 취향과 알고리즘이 잘 일치해요! 가끔 새로운 시야가 필요할 때만 다른 분야 영상 1~2개를 눌러 환기해 보세요.`;
    }
  }

  return {
    sourceLabel: `구독 ${subscriptions.length}개 · 좋아요 ${totalLikes}개 · 재생목록 ${playlists.length}개(${playlistVideos.length}곡/영상) 분석`,
    summaryTakeaway: {
      whatAnalyzed: totalReactions < 10 ? `구독 채널 ${subscriptions.length}개와 반응(좋아요·재생목록) ${totalReactions}개를 분석했어요. 아직 좋아요·재생목록 표본이 적어 구독 성향 비중이 크게 반영되었습니다.` : `구독 중인 채널 ${subscriptions.length}개의 주제와 최근 좋아요·재생목록에 담은 영상 ${totalReactions}개를 대조해, 내가 구독으로 세팅해 둔 관심사와 실제 손이 가는 관심사의 차이를 분석했어요.`,
      soWhat,
      nextAction,
    },
    scores: { concentration, depth, intent },
    highlights: {
      topChannels: topChannels.length > 0 ? topChannels : [{ name: "채널 정보 없음", count: "-" }],
      mostWatchedCreator: topCreator
        ? {
            name: topCreator[0],
            detail: topCreator[1].sub
              ? `구독 중이면서 최근 좋아요 ${topCreator[1].likes}개가 모인 채널이에요.`
              : `구독은 안 했지만 최근 좋아요 ${topCreator[1].likes}개를 누른 채널이에요.`,
          }
        : { name: "집계 불가", detail: "구독/좋아요 데이터가 부족해요." },
      topInterests: sortedInterests.slice(0, 3).map((b) => ({ name: b.topic, pct: `${b.consumption_pct}%` })),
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
  const hourlyCounts = Array(24).fill(0) as number[];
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
        const h = dt.getHours();
        hourlyCounts[h] = (hourlyCounts[h] || 0) + 1;
        if (h >= 0 && h < 6) nightCount++;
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
    summaryTakeaway: {
      whatAnalyzed: `업로드하신 ${filename}의 시청 ${watchCount.toLocaleString()}건과 검색 ${searchCount.toLocaleString()}건을 바탕으로 실제 시청 편식도·쇼츠 비중·심야 리듬을 계산했어요.`,
      soWhat: topCreator
        ? `전체 시청의 ${topCreatorPct}%가 '${topCreator[0]}' 채널에 집중되어 있고, 심야(00~06시) 시청 비중은 ${nightPct}%입니다.`
        : `총 ${watchCount.toLocaleString()}건의 시청 이력 중 쇼츠 비중은 ${100 - depth}%로 나타났어요.`,
      nextAction:
        nightPct >= 30
          ? "심야 시간대 시청 비중이 높은 편이에요. 취침 30분 전에는 자동 재생을 꺼두면 수면 리듬을 지키는 데 도움이 됩니다."
          : "자주 다시 보는 채널과 검색 키워드를 아래에서 확인해 내 실제 관심사의 흐름을 점검해 보세요.",
    },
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
      hourlyCounts,
      searches: Object.entries(searchWords)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([keyword, count]) => ({ keyword, count, badge: `${count}회` })),
    },
  };
}


export function analyzeCommentsList(commentTexts: string[]) {
  if (!commentTexts.length) return undefined;
  const total = commentTexts.length;
  const totalLen = commentTexts.reduce((s, t) => s + t.length, 0);
  const avgLength = Math.round(totalLen / total);

  const toneLabel =
    avgLength < 18
      ? "짧고 굵은 리액션파"
      : avgLength >= 40
      ? "정성 리뷰 · 진지 소통파"
      : "담백한 한 줄 피드백파";

  const stop = new Set(["진짜", "너무", "정말", "완전", "그냥", "영상", "이거", "오늘", "ㅋㅋ", "ㅋㅋㅋ", "ㅎㅎ", "감사", "감사합니다", "보고", "하는", "있는", "the", "and", "for", "this", "that"]);
  const wordCounts: Record<string, number> = {};
  for (const txt of commentTexts) {
    const tokens = txt
      .replace(/[^0-9a-zA-Z가-힣ㄱ-ㅎㅏ-ㅣ\s]/g, " ")
      .split(/\s+/)
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w.length >= 2 && !stop.has(w));
    for (const w of tokens) {
      wordCounts[w] = (wordCounts[w] || 0) + 1;
    }
  }

  const topKeywords = Object.entries(wordCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([w]) => w);

  const samples = commentTexts
    .filter((t) => t.length >= 4)
    .slice(0, 3)
    .map((t) => (t.length > 68 ? `${t.slice(0, 68)}…` : t));

  return {
    total,
    avgLength,
    toneLabel,
    topKeywords,
    samples,
  };
}
