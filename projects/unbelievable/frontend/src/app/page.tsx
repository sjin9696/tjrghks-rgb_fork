"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import YoutubeMbtiSurvey, { SurveyScores } from "@/components/YoutubeMbtiSurvey";
import GoogleOAuthFactCheck from "@/components/GoogleOAuthFactCheck";
import { getPersonaByScores, PERSONA_CATALOG } from "@/data/personaCatalog";
import { analyzeTakeoutJsonClient, FactCheckResult } from "@/utils/youtubeAnalyzer";

type PageView = "landing" | "survey" | "result" | "types";

function UnbelievableApp() {
  const searchParams = useSearchParams();
  const [page, setPage] = useState<PageView>("landing");
  const [surveyScores, setSurveyScores] = useState<SurveyScores>({ concentration: 65, depth: 35, intent: 60 });
  const [factCheck, setFactCheck] = useState<FactCheckResult | null>(null);
  const [copied, setCopied] = useState(false);

  // URL 파라미터(?c=78&d=28&i=34)로 공유된 결과 바로 열기
  useEffect(() => {
    const c = searchParams.get("c");
    const d = searchParams.get("d");
    const i = searchParams.get("i");
    if (c && d && i) {
      setSurveyScores({ concentration: Number(c), depth: Number(d), intent: Number(i) });
      setPage("result");
    }
  }, [searchParams]);

  const activeScores = factCheck ? factCheck.scores : surveyScores;
  const persona = getPersonaByScores(activeScores);

  const handleCopyShareUrl = async () => {
    const url = `${window.location.origin}/?c=${activeScores.concentration}&d=${activeScores.depth}&i=${activeScores.intent}`;
    const text = `${persona.shareText}\n${url}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTakeoutFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "[]"));
        if (Array.isArray(parsed)) {
          setFactCheck(analyzeTakeoutJsonClient(parsed, file.name));
        }
      } catch {}
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="sticky top-0 z-30 border-b border-neutral-900 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button type="button" onClick={() => setPage("landing")} className="flex items-center gap-2">
            <span className="bg-neutral-900 px-1.5 py-0.5 font-mono text-xs font-bold text-white">U</span>
            <span className="text-base font-black tracking-tight">UNBELIEVABLE</span>
          </button>
          <nav className="flex items-center gap-1">
            {(["landing", "survey", "types"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`border px-3 py-1.5 text-xs font-bold transition ${
                  page === p ? "border-neutral-900 bg-neutral-900 text-white" : "border-transparent text-neutral-600 hover:border-neutral-300"
                }`}
              >
                {p === "landing" ? "홈" : p === "survey" ? "성향 테스트" : "8유형 도감"}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        {page === "landing" && (
          <div className="space-y-8">
            <p className="font-mono text-xs font-bold text-red-600">YOUTUBE PERSONALITY TEST</p>
            <h1 className="text-4xl font-black leading-tight sm:text-5xl">
              내가 아는 나와 알고리즘 속 나, 얼마나 다를까요?
            </h1>
            <p className="max-w-2xl border-l-4 border-neutral-900 pl-4 text-base font-medium text-neutral-700">
              "유튜브 기록은 내가 남에게 보여주고 싶은 이력서가 아니라, 아무도 안 볼 때 내가 시간을 쓴 가장 솔직한 일기장이다."
            </p>
            <button
              type="button"
              onClick={() => setPage("survey")}
              className="border border-neutral-900 bg-neutral-900 px-7 py-4 text-sm font-black text-white hover:bg-neutral-800 transition"
            >
              유튜브 성향 테스트 시작하기 (9문항) →
            </button>
          </div>
        )}

        {page === "survey" && (
          <YoutubeMbtiSurvey
            onComplete={(scores) => {
              setSurveyScores(scores);
              setFactCheck(null);
              setPage("result");
            }}
          />
        )}

        {page === "result" && (
          <div className="space-y-6">
            <div className="border-2 border-neutral-900 bg-neutral-950 p-6 text-white sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="space-y-3">
                  <span className="border border-neutral-600 px-2.5 py-1 font-mono text-xs font-bold">
                    TYPE : {persona.code}
                  </span>
                  <h2 className="text-3xl font-black">
                    {persona.emoji} {persona.name}
                  </h2>
                  <p className="text-sm text-neutral-300">{persona.oneLiner}</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="border border-white bg-white px-5 py-3 text-xs font-black text-neutral-950"
                >
                  {copied ? "링크 복사됨!" : "내 결과 링크 공유"}
                </button>
              </div>
            </div>

            <div className="border border-neutral-900 bg-white p-6">
              <span className="font-mono text-xs font-bold text-red-600">REAL HABITS</span>
              <h3 className="mt-1 text-lg font-black">이 유형의 유튜브 시청 습관</h3>
              <p className="mt-3 text-sm leading-7 text-neutral-800">{persona.habitStory}</p>
            </div>

            <div className="border-2 border-neutral-900 bg-neutral-50 p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <span className="font-mono text-xs font-bold text-red-600">OPTIONAL FACT-CHECK</span>
                  <h3 className="mt-1 text-lg font-black">실제 유튜브 기록으로 팩트체크해 보기</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  <GoogleOAuthFactCheck onComplete={(res) => setFactCheck(res)} />
                  <label className="cursor-pointer border border-neutral-900 bg-white px-4 py-2.5 text-xs font-bold">
                    Takeout JSON 올리기
                    <input type="file" accept=".json,application/json" onChange={handleTakeoutFile} className="hidden" />
                  </label>
                </div>
              </div>

              {factCheck && (
                <div className="mt-6 space-y-4 border-t border-neutral-300 pt-5">
                  <p className="font-mono text-xs font-bold text-neutral-600">{factCheck.sourceLabel}</p>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="border border-neutral-900 bg-white p-4">
                      <h4 className="text-sm font-black">가장 많이 방문한 채널</h4>
                      <ul className="mt-2 space-y-1 text-xs">
                        {factCheck.highlights.topChannels.map((c) => (
                          <li key={c.name} className="flex justify-between">
                            <span>{c.name}</span>
                            <span className="font-mono font-bold">{c.count}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="border border-neutral-900 bg-white p-4">
                      <h4 className="text-sm font-black">최애 크리에이터</h4>
                      <p className="mt-2 text-lg font-black">{factCheck.highlights.mostWatchedCreator.name}</p>
                      <p className="mt-1 text-xs text-neutral-600">{factCheck.highlights.mostWatchedCreator.detail}</p>
                    </div>
                    <div className="border border-neutral-900 bg-white p-4">
                      <h4 className="text-sm font-black">주요 관심사</h4>
                      <ul className="mt-2 space-y-1 text-xs">
                        {factCheck.highlights.topInterests.map((t) => (
                          <li key={t.name} className="flex justify-between">
                            <span>{t.name}</span>
                            <span className="font-mono font-bold text-red-600">{t.pct}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {page === "types" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {Object.values(PERSONA_CATALOG).map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => {
                  setSurveyScores({
                    depth: p.code[0] === "L" ? 78 : 22,
                    concentration: p.code[1] === "D" ? 78 : 22,
                    intent: p.code[2] === "A" ? 78 : 22,
                  });
                  setFactCheck(null);
                  setPage("result");
                }}
                className="border border-neutral-900 bg-white p-5 text-left hover:bg-neutral-50"
              >
                <span className="font-mono text-xs font-bold text-red-600">TYPE : {p.code}</span>
                <h3 className="mt-1 text-lg font-black">{p.emoji} {p.name}</h3>
                <p className="mt-1 text-xs text-neutral-600">{p.oneLiner}</p>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">로딩 중...</div>}>
      <UnbelievableApp />
    </Suspense>
  );
}
