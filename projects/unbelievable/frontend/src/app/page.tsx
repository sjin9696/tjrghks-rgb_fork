"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import YoutubeMbtiSurvey, { SurveyScores } from "@/components/YoutubeMbtiSurvey";
import GoogleOAuthFactCheck from "@/components/GoogleOAuthFactCheck";
import { getPersonaByScores, PERSONA_CATALOG } from "@/data/personaCatalog";
import { analyzeTakeoutJsonClient, FactCheckResult } from "@/utils/youtubeAnalyzer";

type PageView = "landing" | "survey" | "result" | "types";

const METRIC_META = [
  { key: "concentration" as const, label: "취향 편식도", question: "얼마나 한 우물만 파나요?", left: "골고루 탐험", right: "한 우물 몰입" },
  { key: "depth" as const, label: "시청 호흡", question: "짧게 훑나요, 길게 보나요?", left: "짧고 빠르게", right: "길고 깊게" },
  { key: "intent" as const, label: "시청 주도권", question: "직접 고르나요, 추천에 맡기나요?", left: "추천 흐름대로", right: "직접 찾아서" },
];

function UnbelievableApp() {
  const searchParams = useSearchParams();
  const [page, setPage] = useState<PageView>("landing");
  const [surveyScores, setSurveyScores] = useState<SurveyScores>({ concentration: 65, depth: 35, intent: 60 });
  const [factCheck, setFactCheck] = useState<FactCheckResult | null>(null);
  const [copied, setCopied] = useState(false);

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
  const bestMatch = PERSONA_CATALOG[persona.bestMatch.code];
  const worstMatch = PERSONA_CATALOG[persona.worstMatch.code];

  // 설문 vs 실제 반전 계산
  const getTwistBanner = () => {
    if (!factCheck) return null;
    const names: Record<keyof SurveyScores, string> = {
      concentration: "취향 편식도",
      depth: "시청 호흡",
      intent: "시청 주도권",
    };
    let topKey: keyof SurveyScores = "concentration";
    let maxDiff = -1;
    for (const k of ["concentration", "depth", "intent"] as const) {
      const diff = Math.abs(factCheck.scores[k] - surveyScores[k]);
      if (diff > maxDiff) {
        maxDiff = diff;
        topKey = k;
      }
    }
    if (maxDiff < 15) {
      return {
        isMatch: true,
        text: `설문으로 응답한 내 모습(${surveyScores[topKey]}점)과 실제 기록(${Math.round(factCheck.scores[topKey])}점)이 거의 일치해요!`,
      };
    }
    return {
      isMatch: false,
      text: `설문에서는 ${names[topKey]}을 ${surveyScores[topKey]}점처럼 답했지만, 실제 데이터는 ${Math.round(factCheck.scores[topKey])}점으로 나타났어요.`,
    };
  };

  const twist = getTwistBanner();

  const handleCopyShareUrl = async () => {
    const url = `${window.location.origin}/?c=${activeScores.concentration}&d=${activeScores.depth}&i=${activeScores.intent}`;
    const text = `${persona.shareText}\n"유튜브 기록은 아무도 안 볼 때 내가 시간을 쓴 가장 솔직한 일기장이다."\n${url}`;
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
                  page === p || (page === "result" && p === "survey")
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-transparent text-neutral-600 hover:border-neutral-300"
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
          <div className="space-y-12">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <span className="inline-flex items-center gap-2 border border-neutral-900 px-2.5 py-1 font-mono text-xs font-bold">
                  <span className="h-2 w-2 bg-red-600" />
                  YOUTUBE PERSONALITY TEST · 12 STATEMENTS
                </span>
                <h1 className="text-4xl font-black leading-[1.18] tracking-tight sm:text-5xl">
                  내가 아는 나와<br />
                  알고리즘 속 나,<br />
                  <span className="underline decoration-red-600 decoration-4 underline-offset-4">얼마나 다를까요?</span>
                </h1>
                <p className="border-l-4 border-neutral-900 pl-4 text-base font-medium leading-relaxed text-neutral-700">
                  "유튜브 기록은 내가 남에게 보여주고 싶은 이력서가 아니라, 아무도 안 볼 때 내가 시간을 쓴 가장 솔직한 일기장이다."
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => setPage("survey")}
                    className="border border-neutral-900 bg-neutral-900 px-7 py-4 text-sm font-black text-white hover:bg-neutral-800 transition"
                  >
                    유튜브 성향 테스트 시작하기 (12문항) →
                  </button>
                  <span className="font-mono text-xs text-neutral-500">약 1분 소요 · 회원가입 없음</span>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative border-2 border-neutral-900 bg-white p-6 shadow-[4px_4px_0px_#111111]">
                  <div className="absolute -top-3 right-5 rotate-[-4deg] border-2 border-red-600 bg-white px-2.5 py-0.5 font-mono text-[11px] font-black text-red-600">
                    FACT CHECKED
                  </div>
                  <div className="flex items-center justify-between border-b border-neutral-200 pb-3 font-mono text-xs">
                    <span className="text-neutral-500">SAMPLE RECEIPT</span>
                    <span className="font-black">TYPE : SDP</span>
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <span className="text-3xl">🌀</span>
                    <div>
                      <p className="text-xs font-bold text-red-600">9문항 테스트 + 실제 기록 팩트체크</p>
                      <h2 className="text-xl font-black">취향 저격 쇼츠 무한 루프러</h2>
                    </div>
                  </div>
                  <div className="mt-5 space-y-2 border-y border-dashed border-neutral-400 py-4 font-mono text-sm">
                    <div className="flex justify-between">
                      <span className="text-neutral-600">구독 (이상)</span>
                      <span className="font-bold">IT·경제 52%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-600">실제 좋아요 (현실)</span>
                      <span className="font-bold text-red-600">예능·엔터 58%</span>
                    </div>
                  </div>
                  <p className="mt-4 text-xs text-neutral-600">
                    "먼저 12문항 테스트로 내 유형을 찾고, Google 로그인으로 실제 기록을 팩트체크해 보세요."
                  </p>
                </div>
              </div>
            </div>

            <div className="grid divide-y divide-neutral-200 border-t border-neutral-200 md:grid-cols-3 md:divide-x md:divide-y-0">
              <div className="py-6 md:pr-6">
                <span className="font-mono text-xs font-bold text-red-600">STEP 01 · 1분</span>
                <p className="mt-1 font-bold">12개 6단계 동의 척도 테스트</p>
                <p className="mt-1 text-xs text-neutral-600">MBTI처럼 6단계 강도로 내 취향·호흡·주도권을 정밀 측정합니다.</p>
              </div>
              <div className="py-6 md:px-6">
                <span className="font-mono text-xs font-bold">STEP 02 · 즉시</span>
                <p className="mt-1 font-bold">8유형 캐릭터 &amp; 궁합 결과지</p>
                <p className="mt-1 text-xs text-neutral-600">생활 습관 관찰문, 3지표 스펙트럼, 환상의 짝꿍·상극 유형을 확인합니다.</p>
              </div>
              <div className="py-6 md:pl-6">
                <span className="font-mono text-xs font-bold">STEP 03 · 선택</span>
                <p className="mt-1 font-bold">Google 로그인 / Takeout 팩트체크</p>
                <p className="mt-1 text-xs text-neutral-600">구독 vs 실제 소비 비교, 최애 채널, 심야 리듬까지 한눈에 봅니다.</p>
              </div>
            </div>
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
            <div className="flex items-center justify-between border-b-2 border-neutral-900 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-red-600">ANALYSIS RESULT</span>
                <h2 className="mt-1 text-2xl font-black">내 유튜브 성향 결과지</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFactCheck(null);
                  setPage("survey");
                }}
                className="border border-neutral-900 px-4 py-2 text-xs font-bold hover:bg-neutral-100"
              >
                테스트 다시 하기
              </button>
            </div>

            {/* 1. 캐릭터 공유 카드 */}
            <div className="border-2 border-neutral-900 bg-neutral-950 p-6 text-white shadow-[4px_4px_0px_#111111] sm:p-8">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="border border-neutral-600 bg-neutral-900 px-2.5 py-1 font-bold">
                      TYPE : {persona.code}
                    </span>
                    <span className="border border-red-500 bg-red-600/20 px-2.5 py-1 font-bold text-red-400">
                      {factCheck ? "실제 데이터 팩트체크 반영" : "12문항 성향 테스트 결과"}
                    </span>
                    {factCheck?.rhythm.badges.map((b) => (
                      <span key={b} className="border border-neutral-600 px-2.5 py-1 font-bold text-neutral-200">
                        {b}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-4xl">{persona.emoji}</span>
                    <h2 className="text-2xl font-black sm:text-3xl">{persona.name}</h2>
                  </div>
                  <p className="text-sm text-neutral-300">{persona.oneLiner}</p>
                  <p className="font-mono text-xs text-neutral-400">{persona.tags.join(" · ")}</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="shrink-0 border border-white bg-white px-5 py-3 text-xs font-black text-neutral-950 hover:bg-neutral-200"
                >
                  {copied ? "링크 복사됨!" : "내 결과 링크 복사"}
                </button>
              </div>

              {twist && (
                <div className="mt-5 border-t border-neutral-800 pt-4 text-sm text-neutral-200">
                  <span className={`mr-2 font-mono font-bold ${twist.isMatch ? "text-white" : "text-red-400"}`}>
                    {twist.isMatch ? "[메타인지 적중]" : "[설문 vs 실제 반전!]"}
                  </span>
                  {twist.text}
                </div>
              )}
            </div>

            {/* 2. 생활 습관 관찰문 + 궁합 + 한 스푼 팁 */}
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="border border-neutral-900 bg-white p-6 lg:col-span-7">
                <span className="font-mono text-xs font-bold text-red-600">REAL HABITS</span>
                <h3 className="mt-1 text-lg font-black">이 유형의 유튜브 시청 습관</h3>
                <p className="mt-3 text-[15px] leading-7 text-neutral-800">{persona.habitStory}</p>
                <div className="mt-5 border-t border-neutral-200 pt-4">
                  <span className="font-mono text-xs font-bold text-neutral-500">ONE SPOON TIP</span>
                  <p className="mt-1 text-sm font-medium text-neutral-800">{persona.tip}</p>
                </div>
              </div>

              <div className="border border-neutral-900 bg-neutral-50 p-6 lg:col-span-5">
                <span className="font-mono text-xs font-bold text-neutral-500">COMPATIBILITY</span>
                <h3 className="mt-1 text-lg font-black">알고리즘 궁합</h3>
                <div className="mt-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFactCheck(null);
                      setSurveyScores({
                        depth: bestMatch.code[0] === "L" ? 78 : 22,
                        concentration: bestMatch.code[1] === "D" ? 78 : 22,
                        intent: bestMatch.code[2] === "A" ? 78 : 22,
                      });
                    }}
                    className="w-full border border-neutral-900 bg-white p-4 text-left hover:bg-neutral-100"
                  >
                    <div className="flex justify-between font-mono text-xs">
                      <span className="font-bold text-red-600">환상의 짝꿍</span>
                      <span className="text-neutral-500">구경하기 →</span>
                    </div>
                    <p className="mt-1 font-black">
                      {bestMatch.emoji} {bestMatch.name} ({bestMatch.code})
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-600">{persona.bestMatch.reason}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFactCheck(null);
                      setSurveyScores({
                        depth: worstMatch.code[0] === "L" ? 78 : 22,
                        concentration: worstMatch.code[1] === "D" ? 78 : 22,
                        intent: worstMatch.code[2] === "A" ? 78 : 22,
                      });
                    }}
                    className="w-full border border-neutral-300 bg-white p-4 text-left hover:border-neutral-900"
                  >
                    <div className="flex justify-between font-mono text-xs">
                      <span className="font-bold text-neutral-500">대환장 상극</span>
                      <span className="text-neutral-500">구경하기 →</span>
                    </div>
                    <p className="mt-1 font-black">
                      {worstMatch.emoji} {worstMatch.name} ({worstMatch.code})
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-600">{persona.worstMatch.reason}</p>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. 범용 3지표 스펙트럼 바 */}
            <div className="grid gap-5 md:grid-cols-3">
              {METRIC_META.map((m) => {
                const val = Math.round(activeScores[m.key]);
                const clamped = Math.max(4, Math.min(96, val));
                const desc =
                  val >= 65
                    ? `${m.right} 성향이 아주 뚜렷하게 나타났어요.`
                    : val <= 35
                    ? `${m.left} 성향이 아주 뚜렷하게 나타났어요.`
                    : val >= 50
                    ? `약간 ${m.right} 쪽으로 기울어 있어요.`
                    : `약간 ${m.left} 쪽으로 기울어 있어요.`;
                return (
                  <div key={m.key} className="flex flex-col justify-between border border-neutral-900 bg-white p-6">
                    <div>
                      <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                        <span className="font-mono text-xs font-bold text-neutral-500">{m.label}</span>
                        <span className="font-mono text-2xl font-black">
                          {val}
                          <span className="text-xs font-medium text-neutral-400">/100</span>
                        </span>
                      </div>
                      <h4 className="mt-4 text-base font-black">{m.question}</h4>
                      <div className="mt-5">
                        <div className="relative h-2.5 w-full bg-neutral-200">
                          <div className="h-full bg-neutral-900 transition-all" style={{ width: `${clamped}%` }} />
                          <div
                            className="absolute top-1/2 h-5 w-1.5 -translate-x-1/2 -translate-y-1/2 bg-red-600 transition-all"
                            style={{ left: `${clamped}%` }}
                          />
                        </div>
                        <div className="mt-2 flex justify-between text-xs font-bold text-neutral-500">
                          <span>{m.left}</span>
                          <span>{m.right}</span>
                        </div>
                      </div>
                    </div>
                    <p className="mt-4 border-t border-neutral-200 pt-3 text-xs leading-relaxed text-neutral-700">{desc}</p>
                  </div>
                );
              })}
            </div>

            {/* 4. 실제 유튜브 기록 팩트체크 */}
            <div className="border-2 border-neutral-900 bg-neutral-50 p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <span className="font-mono text-xs font-bold text-red-600">OPTIONAL FACT-CHECK</span>
                  <h3 className="mt-1 text-lg font-black">실제 유튜브 기록으로 팩트체크해 보기</h3>
                  <p className="mt-1 text-xs text-neutral-600">
                    Google 로그인으로 구독·좋아요를 비교하거나, Takeout JSON으로 심야 리듬과 검색어까지 확인할 수 있어요.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <GoogleOAuthFactCheck onComplete={(res) => setFactCheck(res)} />
                  <label className="cursor-pointer border border-neutral-900 bg-white px-4 py-2.5 text-xs font-bold hover:bg-neutral-100">
                    Takeout JSON 올리기
                    <input type="file" accept=".json,application/json" onChange={handleTakeoutFile} className="hidden" />
                  </label>
                </div>
              </div>

              {factCheck && (
                <div className="mt-6 space-y-6 border-t border-neutral-300 pt-6">
                  {/* 설문(예상) vs 실제(팩트) 3축 나란히 비교 카드 */}
                  <div className="border-2 border-neutral-900 bg-white p-5 sm:p-6">
                    <div className="border-b border-neutral-200 pb-3">
                      <span className="font-mono text-xs font-bold text-red-600">SURVEY VS ACTUAL · 설문과 실제 습관 비교</span>
                      <h4 className="mt-1 text-base font-black">내가 생각한 나(설문) vs 실제 유튜브 흔적(팩트)</h4>
                    </div>
                    <div className="mt-5 grid gap-5 md:grid-cols-3">
                      {METRIC_META.map((m) => {
                        const expected = Math.round(surveyScores[m.key]);
                        const actual = Math.round(factCheck.scores[m.key]);
                        const diff = actual - expected;
                        const absDiff = Math.abs(diff);
                        const diffLabel =
                          absDiff < 10
                            ? "거의 일치"
                            : diff > 0
                            ? `+${diff}점 더 ${m.right}`
                            : `${diff}점 더 ${m.left}`;
                        return (
                          <div key={m.key} className="space-y-3 border border-neutral-200 bg-neutral-50 p-4">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs font-bold text-neutral-700">{m.label}</span>
                              <span className={`font-mono text-[11px] font-bold ${absDiff >= 15 ? "text-red-600" : "text-neutral-600"}`}>
                                {diffLabel}
                              </span>
                            </div>
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-neutral-500">설문 (예상)</span>
                                <span className="font-mono font-bold text-neutral-700">{expected}점</span>
                              </div>
                              <div className="h-2 w-full bg-neutral-200">
                                <div className="h-full bg-neutral-400" style={{ width: `${Math.min(100, expected)}%` }} />
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-neutral-950">실제 (팩트)</span>
                                <span className="font-mono font-bold text-red-600">{actual}점</span>
                              </div>
                              <div className="h-2 w-full bg-neutral-200">
                                <div className="h-full bg-neutral-950" style={{ width: `${Math.min(100, actual)}%` }} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-2 border-neutral-900 bg-white p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3">
                      <span className="font-mono text-xs font-bold text-red-600">INSIGHT SUMMARY · 그래서 이게 무슨 뜻인가요?</span>
                      <span className="font-mono text-xs font-bold text-neutral-500">{factCheck.sourceLabel}</span>
                    </div>
                    <div className="mt-4 space-y-3 text-sm leading-relaxed text-neutral-800">
                      <p><strong className="font-bold text-neutral-950">1. 무엇을 분석했나요?</strong> {factCheck.summaryTakeaway.whatAnalyzed}</p>
                      <p><strong className="font-bold text-neutral-950">2. 내 알고리즘 상태는?</strong> {factCheck.summaryTakeaway.soWhat}</p>
                      <p className="border-t border-neutral-200 pt-3"><strong className="font-bold text-red-600">3. 이렇게 활용해 보세요:</strong> {factCheck.summaryTakeaway.nextAction}</p>
                    </div>
                  </div>

                  {/* 최다 방문 채널 / 최애 크리에이터 / 주요 관심사 */}
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="border border-neutral-900 bg-white p-5">
                      <span className="font-mono text-[11px] font-bold text-red-600">TOP CHANNELS</span>
                      <h4 className="mt-1 text-base font-black">가장 많이 반응한 채널</h4>
                      <ul className="mt-3 space-y-2 text-sm">
                        {factCheck.highlights.topChannels.map((c, idx) => (
                          <li key={c.name} className="flex justify-between border-b border-neutral-100 pb-1 last:border-b-0">
                            <span className="font-bold">
                              <span className="mr-2 font-mono text-xs text-neutral-400">0{idx + 1}</span>
                              {c.name}
                            </span>
                            <span className="font-mono text-xs font-bold">{c.count}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="border border-neutral-900 bg-white p-5">
                      <span className="font-mono text-[11px] font-bold text-neutral-500">MOST WATCHED</span>
                      <h4 className="mt-1 text-base font-black">최애 크리에이터</h4>
                      <p className="mt-3 text-xl font-black">{factCheck.highlights.mostWatchedCreator.name}</p>
                      <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                        {factCheck.highlights.mostWatchedCreator.detail}
                      </p>
                    </div>
                    <div className="border border-neutral-900 bg-white p-5">
                      <span className="font-mono text-[11px] font-bold text-neutral-500">TOP INTERESTS</span>
                      <h4 className="mt-1 text-base font-black">내 관심사가 가장 많은 분야</h4>
                      <ul className="mt-3 space-y-2 text-sm">
                        {factCheck.highlights.topInterests.map((t) => (
                          <li key={t.name} className="flex justify-between border-b border-neutral-100 pb-1 last:border-b-0">
                            <span className="font-bold">{t.name}</span>
                            <span className="font-mono text-xs font-bold text-red-600">{t.pct}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* 분야별 구독(이상) vs 실제 소비(현실) 이중 막대 */}
                  {factCheck.idealVsReal.available && factCheck.idealVsReal.breakdown.length > 0 && (
                    <div className="border border-neutral-900 bg-white p-6">
                      <div className="flex flex-col justify-between gap-3 border-b border-neutral-200 pb-4 sm:flex-row sm:items-center">
                        <div>
                          <h4 className="text-base font-black">분야별 구독(이상) vs 실제 좋아요(현실)</h4>
                          <p className="mt-1 text-sm text-neutral-700">{factCheck.idealVsReal.gapMessage}</p>
                        </div>
                        {factCheck.idealVsReal.alignmentScore !== null && (
                          <span className="shrink-0 border border-neutral-900 px-3 py-1 font-mono text-xs font-bold">
                            일치도 {factCheck.idealVsReal.alignmentScore}%
                          </span>
                        )}
                      </div>
                      <div className="mt-4 flex gap-6 text-xs font-bold text-neutral-600">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2.5 w-2.5 bg-neutral-300" />
                          구독 비율 (이상)
                        </span>
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2.5 w-2.5 bg-neutral-900" />
                          실제 좋아요 비율 (현실)
                        </span>
                      </div>
                      <div className="mt-5 space-y-4">
                        {factCheck.idealVsReal.breakdown.map((item) => {
                          const sign = item.diff_pct > 0 ? "+" : "";
                          return (
                            <div key={item.topic} className="space-y-1.5">
                              <div className="flex justify-between text-sm">
                                <span className="font-bold">{item.topic}</span>
                                <span className={`font-mono text-xs font-bold ${item.diff_pct > 5 ? "text-red-600" : "text-neutral-500"}`}>
                                  {sign}
                                  {item.diff_pct}%p
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="h-2 flex-1 bg-neutral-100">
                                  <div className="h-full bg-neutral-300" style={{ width: `${Math.min(100, item.subscription_pct)}%` }} />
                                </div>
                                <span className="w-12 text-right font-mono text-xs text-neutral-500">{item.subscription_pct}%</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="h-2 flex-1 bg-neutral-100">
                                  <div className="h-full bg-neutral-900" style={{ width: `${Math.min(100, item.consumption_pct)}%` }} />
                                </div>
                                <span className="w-12 text-right font-mono text-xs font-bold">{item.consumption_pct}%</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Takeout 리듬 & 이주의 검색어 */}
                  {factCheck.rhythm.available && (
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="border border-neutral-900 bg-white p-6">
                        <h4 className="text-base font-black">심야 시청 · 재시청 리듬</h4>
                        <div className="mt-4 grid grid-cols-2 divide-x divide-neutral-200 border border-neutral-200">
                          <div className="p-4">
                            <p className="text-xs text-neutral-500">심야 시청 (00~06시)</p>
                            <p className="mt-1 font-mono text-2xl font-bold">{factCheck.rhythm.nightPct}%</p>
                          </div>
                          <div className="p-4">
                            <p className="text-xs text-neutral-500">재시청 비율</p>
                            <p className="mt-1 font-mono text-2xl font-bold text-red-600">{factCheck.rhythm.rewatchPct}%</p>
                          </div>
                        </div>
                      </div>
                      <div className="border border-neutral-900 bg-white p-6">
                        <h4 className="border-b border-neutral-200 pb-3 text-base font-black">이주의 내 머릿속 실검</h4>
                        <ul className="mt-3 space-y-2 text-sm">
                          {factCheck.rhythm.searches.length > 0 ? (
                            factCheck.rhythm.searches.map((s, idx) => (
                              <li key={s.keyword} className="flex justify-between">
                                <span className="font-bold">
                                  <span className="mr-2 font-mono text-xs text-red-600">{idx + 1}</span>
                                  {s.keyword}
                                </span>
                                <span className="font-mono text-xs text-neutral-500">{s.badge}</span>
                              </li>
                            ))
                          ) : (
                            <li className="text-xs text-neutral-500">검색 기록이 포함된 JSON을 올리면 표시됩니다.</li>
                          )}
                        </ul>
                      </div>
                    </div>
                  )}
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
                <h3 className="mt-1 text-lg font-black">
                  {p.emoji} {p.name}
                </h3>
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
