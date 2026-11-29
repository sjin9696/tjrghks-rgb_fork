"use client";

import React, { useState } from "react";
import { SurveyScores } from "@/components/YoutubeMbtiSurvey";
import { getPersonaByScores, PERSONA_CATALOG } from "@/data/personaCatalog";

interface FriendCompareCardProps {
  myScores: SurveyScores;
  initialFriendScores?: SurveyScores | null;
}

function parseScoresFromUrl(raw: string): SurveyScores | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const url = trimmed.startsWith("http")
      ? new URL(trimmed)
      : new URL(trimmed.startsWith("?") ? `https://example.com/${trimmed}` : `https://example.com/?${trimmed}`);
    const c = Number(url.searchParams.get("c"));
    const d = Number(url.searchParams.get("d"));
    const i = Number(url.searchParams.get("i"));
    if ([c, d, i].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) {
      return { concentration: Math.round(c), depth: Math.round(d), intent: Math.round(i) };
    }
  } catch {
    // 정규식 폴백
  }

  const mc = trimmed.match(/[?&]c=(\d{1,3})/);
  const md = trimmed.match(/[?&]d=(\d{1,3})/);
  const mi = trimmed.match(/[?&]i=(\d{1,3})/);
  if (mc && md && mi) {
    return {
      concentration: Math.min(100, Math.max(0, Number(mc[1]))),
      depth: Math.min(100, Math.max(0, Number(md[1]))),
      intent: Math.min(100, Math.max(0, Number(mi[1]))),
    };
  }
  return null;
}

function computeCompatibility(my: SurveyScores, friend: SurveyScores) {
  const myP = getPersonaByScores(my);
  const frP = getPersonaByScores(friend);

  const diffC = Math.abs(my.concentration - friend.concentration);
  const diffD = Math.abs(my.depth - friend.depth);
  const diffI = Math.abs(my.intent - friend.intent);

  // 시청 호흡(depth)이 비슷할수록 기본 궁합 상승, 편식/주도권은 적당히 다르면 시너지
  let score = Math.round(100 - diffD * 0.45 - diffC * 0.25 - diffI * 0.2);
  score = Math.max(22, Math.min(98, score));

  let badge = "알고리즘 공존형";
  let headline = "서로 다른 채널을 보면서도 각자 취향을 존중하는 무난한 사이";

  if (frP.code === myP.bestMatch.code) {
    score = Math.max(score, 92);
    badge = "환상의 짝꿍 매칭";
    headline = myP.bestMatch.reason;
  } else if (frP.code === myP.worstMatch.code) {
    score = Math.min(score, 34);
    badge = "대환장 상극 매칭";
    headline = myP.worstMatch.reason;
  } else if (frP.code === myP.code) {
    score = Math.max(score, 86);
    badge = "소울메이트 도플갱어";
    headline = "유튜브 홈 화면을 바꿔 들어도 위화감이 없을 만큼 시청 습관이 똑 닮았어요.";
  } else if (diffD >= 40) {
    badge = "시청 호흡 충돌 주의";
    headline = "한 명은 40분 풀버전파, 한 명은 1분 쇼츠파라 같이 영상을 틀면 금방 리모컨 다툼이 날 수 있어요.";
  } else if (diffC <= 18 && diffD <= 18) {
    badge = "찰떡 알고리즘 친구";
    headline = "영상 길이와 취향 폭이 비슷해 서로 링크를 공유하면 실패할 확률이 적어요.";
  }

  return { myP, frP, score, badge, headline, diffs: { concentration: diffC, depth: diffD, intent: diffI } };
}

export default function FriendCompareCard({
  myScores,
  initialFriendScores = null,
}: FriendCompareCardProps) {
  const [urlInput, setUrlInput] = useState("");
  const [friendScores, setFriendScores] = useState<SurveyScores | null>(initialFriendScores);
  const [error, setError] = useState<string | null>(null);
  const [copiedPair, setCopiedPair] = useState(false);

  const myPersona = getPersonaByScores(myScores);

  const handleCompare = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseScoresFromUrl(urlInput);
    if (!parsed) {
      setError("올바른 결과 링크(?c=...&d=...&i=...)를 붙여넣어 주세요.");
      return;
    }
    setError(null);
    setFriendScores(parsed);
  };

  const quickSelectType = (code: string) => {
    setError(null);
    setFriendScores({
      depth: code[0] === "L" ? 78 : 22,
      concentration: code[1] === "D" ? 78 : 22,
      intent: code[2] === "A" ? 78 : 22,
    });
  };

  const handleCopyPairUrl = async () => {
    if (!friendScores) return;
    const url = `${window.location.origin}/?c=${Math.round(myScores.concentration)}&d=${Math.round(
      myScores.depth
    )}&i=${Math.round(myScores.intent)}&fc=${friendScores.concentration}&fd=${friendScores.depth}&fi=${
      friendScores.intent
    }`;
    await navigator.clipboard.writeText(url);
    setCopiedPair(true);
    setTimeout(() => setCopiedPair(false), 2000);
  };

  const result = friendScores ? computeCompatibility(myScores, friendScores) : null;

  return (
    <div className="border-2 border-neutral-900 bg-white p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-2 border-b border-neutral-200 pb-4 sm:flex-row sm:items-end">
        <div>
          <span className="font-mono text-xs font-bold text-red-600">FRIEND COMPATIBILITY · 2인 비교</span>
          <h3 className="mt-1 text-lg font-black">친구와 알고리즘 궁합 비교하기</h3>
        </div>
        <p className="text-xs text-neutral-500">친구의 결과 링크를 붙이면 3축 점수를 나란히 대조합니다.</p>
      </div>

      <form onSubmit={handleCompare} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="친구 결과 링크 붙여넣기 (예: https://unbelievable-hazel.vercel.app/?c=72&d=28&i=41)"
          className="flex-1 border border-neutral-900 bg-neutral-50 px-4 py-2.5 font-mono text-xs text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="border border-neutral-900 bg-neutral-900 px-5 py-2.5 text-xs font-black text-white hover:bg-neutral-800"
        >
          궁합 보기 →
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[11px] font-bold text-neutral-500">링크가 없다면 빠른 체험:</span>
        {Object.values(PERSONA_CATALOG).map((p) => (
          <button
            key={p.code}
            type="button"
            onClick={() => quickSelectType(p.code)}
            className={`border px-2 py-1 font-mono text-[11px] font-bold transition ${
              result?.frP.code === p.code
                ? "border-red-600 bg-red-600 text-white"
                : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-900"
            }`}
          >
            {p.emoji} {p.code}
          </button>
        ))}
      </div>

      {error && <p className="mt-3 font-mono text-xs font-bold text-red-600">{error}</p>}

      {result && friendScores && (
        <div className="mt-6 space-y-5 border-t-2 border-neutral-900 pt-5">
          <div className="flex flex-col justify-between gap-4 border border-neutral-900 bg-neutral-50 p-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="bg-neutral-900 px-2 py-0.5 font-bold text-white">나 : {myPersona.code}</span>
                <span className="font-bold text-neutral-400">VS</span>
                <span className="bg-red-600 px-2 py-0.5 font-bold text-white">친구 : {result.frP.code}</span>
                <span className="border border-neutral-900 bg-white px-2 py-0.5 font-bold text-neutral-900">
                  {result.badge}
                </span>
              </div>
              <p className="mt-2 text-base font-black text-neutral-950">
                {myPersona.emoji} {myPersona.name} × {result.frP.emoji} {result.frP.name}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-700">{result.headline}</p>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
              <div className="border-2 border-neutral-900 bg-white px-4 py-2 text-center">
                <p className="font-mono text-[10px] font-bold text-neutral-500">COMPATIBILITY</p>
                <p className="font-mono text-2xl font-black text-red-600">{result.score}%</p>
              </div>
              <button
                type="button"
                onClick={handleCopyPairUrl}
                className="border border-neutral-900 bg-white px-3 py-1.5 font-mono text-[11px] font-bold hover:bg-neutral-100"
              >
                {copiedPair ? "비교 링크 복사됨!" : "2인 비교 링크 복사"}
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              { key: "concentration" as const, label: "취향 편식도" },
              { key: "depth" as const, label: "시청 호흡" },
              { key: "intent" as const, label: "시청 주도권" },
            ].map((ax) => {
              const mv = Math.round(myScores[ax.key]);
              const fv = Math.round(friendScores[ax.key]);
              const diff = Math.abs(mv - fv);
              return (
                <div key={ax.key} className="border border-neutral-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-neutral-900">{ax.label}</span>
                    <span className="font-mono text-[11px] font-bold text-neutral-500">
                      차이 {diff}p
                    </span>
                  </div>
                  <div className="mt-3 space-y-2 font-mono text-xs">
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="font-bold text-neutral-700">나</span>
                        <span className="font-black text-neutral-900">{mv}점</span>
                      </div>
                      <div className="h-2 w-full bg-neutral-100">
                        <div className="h-full bg-neutral-900" style={{ width: `${mv}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className="font-bold text-red-600">친구</span>
                        <span className="font-black text-red-600">{fv}점</span>
                      </div>
                      <div className="h-2 w-full bg-neutral-100">
                        <div className="h-full bg-red-600" style={{ width: `${fv}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
