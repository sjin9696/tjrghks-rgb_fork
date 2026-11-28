"use client";

import React, { useEffect, useState } from "react";

export interface SurveyScores {
  concentration: number;
  depth: number;
  intent: number;
}

interface StatementItem {
  axis: keyof SurveyScores;
  axisName: string;
  statement: string;
  reverse: boolean;
}

const STATEMENTS: StatementItem[] = [
  {
    axis: "concentration",
    axisName: "AXIS 01 · 취향 편식도",
    statement: "밥 먹을 때 볼 새 영상이 없으면 예전에 재밌게 봤던 최애 영상을 또 튼다.",
    reverse: false,
  },
  {
    axis: "concentration",
    axisName: "AXIS 01 · 취향 편식도",
    statement: "알고리즘이 평소와 전혀 다른 낯선 분야 영상을 띄우면 호기심이 생겨 눌러본다.",
    reverse: true,
  },
  {
    axis: "concentration",
    axisName: "AXIS 01 · 취향 편식도",
    statement: "내 알고리즘 피드가 망가질까 봐 관심 없는 주제는 '관심 없음'으로 정리한다.",
    reverse: false,
  },
  {
    axis: "concentration",
    axisName: "AXIS 01 · 취향 편식도",
    statement: "최근 2주간 내 시청 기록을 보면 시사·예능·동물·IT 등 온갖 분야가 다 섞여 있다.",
    reverse: true,
  },
  {
    axis: "depth",
    axisName: "AXIS 02 · 시청 호흡",
    statement: "같은 내용이라면 '3분 핵심 요약'보다 '45분 심층 해설 풀버전'이 더 끌린다.",
    reverse: false,
  },
  {
    axis: "depth",
    axisName: "AXIS 02 · 시청 호흡",
    statement: "잠들기 전 침대에서 쇼츠를 넘기다 보면 어느새 30분 이상 훌쩍 지나가 있다.",
    reverse: true,
  },
  {
    axis: "depth",
    axisName: "AXIS 02 · 시청 호흡",
    statement: "영상 초반 10초가 조금 지루해도 뒤에 나올 본론을 기다리며 끝까지 보는 편이다.",
    reverse: false,
  },
  {
    axis: "depth",
    axisName: "AXIS 02 · 시청 호흡",
    statement: "긴 영상은 주로 1.5배속 이상으로 빠르게 훑거나 핵심 구간만 건너뛰며 본다.",
    reverse: true,
  },
  {
    axis: "intent",
    axisName: "AXIS 03 · 시청 주도권",
    statement: "유튜브 앱을 켜자마자 홈 피드보다 상단 검색창(돋보기)에 먼저 손이 간다.",
    reverse: false,
  },
  {
    axis: "intent",
    axisName: "AXIS 03 · 시청 주도권",
    statement: "정보를 찾으려고 유튜브를 켰다가도 20분 뒤엔 추천 영상을 타고 딴짓을 하고 있다.",
    reverse: true,
  },
  {
    axis: "intent",
    axisName: "AXIS 03 · 시청 주도권",
    statement: "원래 찾으려던 영상만 딱 보고 나면 다음 추천을 누르지 않고 바로 앱을 끈다.",
    reverse: false,
  },
  {
    axis: "intent",
    axisName: "AXIS 03 · 시청 주도권",
    statement: "나에게 유튜브는 필요한 걸 찾는 도구보다 알고리즘이 틀어주는 대로 쉬는 TV에 가깝다.",
    reverse: true,
  },
];

// 가운데(50점) 없는 6단계 강제 척도
const SCALE_OPTIONS = [
  { label: "전혀 아님", score: 10, size: "h-11 w-11 sm:h-12 sm:w-12" },
  { label: "거의 안 그럼", score: 26, size: "h-9 w-9 sm:h-10 sm:w-10" },
  { label: "약간 아닌 편", score: 42, size: "h-7 w-7 sm:h-8 sm:w-8" },
  { label: "약간 그런 편", score: 58, size: "h-7 w-7 sm:h-8 sm:w-8" },
  { label: "자주 그럼", score: 74, size: "h-9 w-9 sm:h-10 sm:w-10" },
  { label: "완전 내 얘기", score: 90, size: "h-11 w-11 sm:h-12 sm:w-12" },
];

export default function YoutubeMbtiSurvey({
  onComplete,
}: {
  onComplete: (scores: SurveyScores) => void;
}) {
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(STATEMENTS.length).fill(null));

  const q = STATEMENTS[qIndex];
  const progressPct = Math.round(((qIndex + 1) / STATEMENTS.length) * 100);

  const handleSelect = (rawScore: number) => {
    const finalScore = q.reverse ? 100 - rawScore : rawScore;
    const next = [...answers];
    next[qIndex] = finalScore;
    setAnswers(next);

    if (qIndex < STATEMENTS.length - 1) {
      setQIndex(qIndex + 1);
      return;
    }

    const sums: Record<keyof SurveyScores, number[]> = { concentration: [], depth: [], intent: [] };
    STATEMENTS.forEach((item, idx) => {
      const val = next[idx];
      if (val !== null) sums[item.axis].push(val);
    });
    const avg = (arr: number[]) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 50);
    onComplete({
      concentration: avg(sums.concentration),
      depth: avg(sums.depth),
      intent: avg(sums.intent),
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["1", "2", "3", "4", "5", "6"].includes(e.key)) {
        const opt = SCALE_OPTIONS[Number(e.key) - 1];
        if (opt) handleSelect(opt.score);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="mx-auto max-w-2xl border-2 border-neutral-900 bg-white p-6 shadow-[4px_4px_0px_#111111] sm:p-10">
      <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3">
        <span className="font-mono text-xs font-bold text-red-600">{q.axisName}</span>
        <span className="font-mono text-xs font-black text-neutral-900">
          {String(qIndex + 1).padStart(2, "0")} / {STATEMENTS.length}
        </span>
      </div>

      <div className="h-1.5 w-full bg-neutral-200">
        <div className="h-full bg-neutral-900 transition-all duration-300" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="my-10 min-h-[110px]">
        <h2 className="text-xl font-black leading-snug text-neutral-950 sm:text-2xl">
          "{q.statement}"
        </h2>
      </div>

      {/* 6단계 MBTI 동의 척도 */}
      <div className="border-t border-b border-neutral-200 py-7">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {SCALE_OPTIONS.map((opt, idx) => {
            const expectedStored = q.reverse ? 100 - opt.score : opt.score;
            const isSelected = answers[qIndex] === expectedStored;
            const isRightSide = idx >= 3;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => handleSelect(opt.score)}
                title={opt.label}
                className="group flex flex-1 flex-col items-center gap-2.5 focus:outline-none"
              >
                <span
                  className={`${opt.size} flex items-center justify-center rounded-full border-2 font-mono text-xs font-bold transition ${
                    isSelected
                      ? isRightSide
                        ? "border-red-600 bg-red-600 text-white"
                        : "border-neutral-900 bg-neutral-900 text-white"
                      : isRightSide
                      ? "border-red-600 bg-white text-red-600 group-hover:bg-red-50"
                      : "border-neutral-900 bg-white text-neutral-900 group-hover:bg-neutral-100"
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="hidden text-center text-[11px] font-bold text-neutral-600 sm:block">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex justify-between text-xs font-extrabold sm:hidden">
          <span className="text-neutral-900">전혀 아님</span>
          <span className="text-red-600">완전 내 얘기</span>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          disabled={qIndex === 0}
          onClick={() => qIndex > 0 && setQIndex(qIndex - 1)}
          className="border border-neutral-300 px-4 py-2 text-xs font-bold text-neutral-700 hover:border-neutral-900 disabled:opacity-40"
        >
          ← 이전 문항
        </button>
        <span className="font-mono text-[11px] text-neutral-400">키보드 1~6 입력 가능</span>
      </div>
    </div>
  );
}
