"use client";

import React, { useEffect, useState } from "react";

export interface SurveyScores {
  concentration: number;
  depth: number;
  intent: number;
}

type AxisKey = keyof SurveyScores;

interface LikertQuestion {
  id: string;
  kind: "likert";
  axis: AxisKey;
  axisName: string;
  scene: string;
  statement: string;
  reverse: boolean;
}

interface ForcedChoiceQuestion {
  id: string;
  kind: "choice";
  axis: AxisKey;
  axisName: string;
  scene: string;
  statement: string;
  optionA: { label: string; sub: string; score: number };
  optionB: { label: string; sub: string; score: number };
  isAdaptive?: boolean;
}

type QuestionItem = LikertQuestion | ForcedChoiceQuestion;

// 스토리텔링 시나리오(9문항) + 양자택일 강제 선택(3문항) = 기본 12문항
const BASE_QUESTIONS: QuestionItem[] = [
  {
    id: "q1",
    kind: "likert",
    axis: "intent",
    axisName: "AXIS 03 · 시청 주도권",
    scene: "SCENE 01 · 아침 이동 중",
    statement: "지하철이나 버스에서 유튜브를 켜자마자 홈 피드보다 상단 검색창(돋보기)에 먼저 손이 간다.",
    reverse: false,
  },
  {
    id: "q2",
    kind: "likert",
    axis: "depth",
    axisName: "AXIS 02 · 시청 호흡",
    scene: "SCENE 02 · 출근길 틈새 시간",
    statement: "영상 초반 10초가 조금 지루해도 뒤에 나올 본론을 기다리며 끝까지 보는 편이다.",
    reverse: false,
  },
  {
    id: "q3",
    kind: "likert",
    axis: "concentration",
    axisName: "AXIS 01 · 취향 편식도",
    scene: "SCENE 03 · 점심 밥친구 고르기",
    statement: "밥 먹을 때 마땅히 볼 새 영상이 없으면 예전에 재밌게 봤던 최애 채널 영상을 또 튼다.",
    reverse: false,
  },
  {
    id: "q4",
    kind: "choice",
    axis: "concentration",
    axisName: "AXIS 01 · 취향 편식도",
    scene: "CHOICE 01 · 오후의 피드 갈림길",
    statement: "평소 전혀 안 보던 낯선 분야의 썸네일이 홈 화면 맨 위에 떴다. 당신의 손가락은?",
    optionA: {
      label: "무슨 내용인지 궁금해서 일단 눌러본다",
      sub: "새로운 분야 탐험파",
      score: 18,
    },
    optionB: {
      label: "내 알고리즘 망가질까 봐 스쳐 지나가거나 정리한다",
      sub: "취향 순도 유지파",
      score: 82,
    },
  },
  {
    id: "q5",
    kind: "likert",
    axis: "intent",
    axisName: "AXIS 03 · 시청 주도권",
    scene: "SCENE 04 · 오후 정보 탐색",
    statement: "필요한 정보를 찾으려고 유튜브를 켰다가도 20분 뒤엔 추천 영상을 타고 딴짓을 하고 있다.",
    reverse: true,
  },
  {
    id: "q6",
    kind: "likert",
    axis: "depth",
    axisName: "AXIS 02 · 시청 호흡",
    scene: "SCENE 05 · 퇴근 후 휴식",
    statement: "긴 영상은 주로 1.5배속 이상으로 빠르게 훑거나 핵심 구간만 건너뛰며 본다.",
    reverse: true,
  },
  {
    id: "q7",
    kind: "likert",
    axis: "concentration",
    axisName: "AXIS 01 · 취향 편식도",
    scene: "SCENE 06 · 알고리즘 성적표",
    statement: "최근 2주간 내 시청 기록을 보면 시사·예능·동물·IT 등 온갖 분야가 다 섞여 있다.",
    reverse: true,
  },
  {
    id: "q8",
    kind: "choice",
    axis: "depth",
    axisName: "AXIS 02 · 시청 호흡",
    scene: "CHOICE 02 · 저녁 30분의 선택",
    statement: "딱 30분만 영상을 볼 수 있다면 지금 더 끌리는 쪽은?",
    optionA: {
      label: "짧고 강렬한 쇼츠·하이라이트 10편 연속 보기",
      sub: "빠른 템포 숏폼파",
      score: 18,
    },
    optionB: {
      label: "40분짜리 심층 해설·다큐 풀버전 1편 몰입하기",
      sub: "깊은 호흡 롱폼파",
      score: 82,
    },
  },
  {
    id: "q9",
    kind: "likert",
    axis: "intent",
    axisName: "AXIS 03 · 시청 주도권",
    scene: "SCENE 07 · 목적 달성 후",
    statement: "원래 찾으려던 영상만 딱 보고 나면 다음 추천을 누르지 않고 바로 앱을 끈다.",
    reverse: false,
  },
  {
    id: "q10",
    kind: "likert",
    axis: "concentration",
    axisName: "AXIS 01 · 취향 편식도",
    scene: "SCENE 08 · 피드 관리 습관",
    statement: "내 피드가 산만해지는 게 싫어서 관심 없는 주제는 '관심 없음'으로 정리하는 편이다.",
    reverse: false,
  },
  {
    id: "q11",
    kind: "likert",
    axis: "depth",
    axisName: "AXIS 02 · 시청 호흡",
    scene: "SCENE 09 · 밤 11시 침대 위",
    statement: "잠들기 전 침대에서 쇼츠를 넘기다 보면 어느새 30분 이상 훌쩍 지나가 있다.",
    reverse: true,
  },
  {
    id: "q12",
    kind: "choice",
    axis: "intent",
    axisName: "AXIS 03 · 시청 주도권",
    scene: "CHOICE 03 · 심야 앱 종료 직전",
    statement: "나에게 유튜브는 어떤 도구에 더 가깝나요?",
    optionA: {
      label: "알고리즘이 틀어주는 대로 기대어 쉬는 TV",
      sub: "추천 흐름 탑승형",
      score: 18,
    },
    optionB: {
      label: "내가 보고 싶은 걸 직접 골라 소비하는 아카이브",
      sub: "직접 탐색 주도형",
      score: 82,
    },
  },
];

// 경계선(45~55점)일 때만 동적으로 추가되는 적응형 결승 문항
const ADAPTIVE_TIEBREAKERS: Record<AxisKey, ForcedChoiceQuestion> = {
  concentration: {
    id: "adapt_c",
    kind: "choice",
    axis: "concentration",
    axisName: "ADAPTIVE CHECK · 취향 편식도 정밀 확인",
    scene: "FINAL TIE-BREAKER",
    statement: "취향 폭이 딱 중간에 걸렸어요! 구독 목록을 열었을 때 실제 내 모습에 더 가까운 쪽은?",
    optionA: {
      label: "여러 분야 채널을 얇고 넓게 구독해 두는 편이다",
      sub: "넓은 탐험형 (W)",
      score: 25,
    },
    optionB: {
      label: "결국 자주 보는 소수 최애 채널만 계속 돌려 본다",
      sub: "깊은 몰입형 (D)",
      score: 75,
    },
    isAdaptive: true,
  },
  depth: {
    id: "adapt_d",
    kind: "choice",
    axis: "depth",
    axisName: "ADAPTIVE CHECK · 시청 호흡 정밀 확인",
    scene: "FINAL TIE-BREAKER",
    statement: "숏폼과 롱폼 비율이 팽팽해요! 요즘 체감상 더 많은 시간을 쓰는 쪽은?",
    optionA: {
      label: "1분 내외 쇼츠나 10분 미만 요약 영상을 더 많이 본다",
      sub: "짧은 호흡 (S)",
      score: 25,
    },
    optionB: {
      label: "20분 이상 긴 영상이나 라디오처럼 틀어두는 편이다",
      sub: "긴 호흡 (L)",
      score: 75,
    },
    isAdaptive: true,
  },
  intent: {
    id: "adapt_i",
    kind: "choice",
    axis: "intent",
    axisName: "ADAPTIVE CHECK · 시청 주도권 정밀 확인",
    scene: "FINAL TIE-BREAKER",
    statement: "주도권 점수가 경계선에 있어요! 어제 마지막으로 본 영상은 어떻게 찾았나요?",
    optionA: {
      label: "홈 피드나 관련 동영상 추천에 떠서 눌렀다",
      sub: "추천 흐름형 (P)",
      score: 25,
    },
    optionB: {
      label: "검색하거나 구독함·알림을 눌러 직접 찾아봤다",
      sub: "직접 주도형 (A)",
      score: 75,
    },
    isAdaptive: true,
  },
};

const SCALE_OPTIONS = [
  { label: "전혀 아님", score: 10, size: "h-11 w-11 sm:h-12 sm:w-12" },
  { label: "거의 안 그럼", score: 26, size: "h-9 w-9 sm:h-10 sm:w-10" },
  { label: "약간 아닌 편", score: 42, size: "h-7 w-7 sm:h-8 sm:w-8" },
  { label: "약간 그런 편", score: 58, size: "h-7 w-7 sm:h-8 sm:w-8" },
  { label: "자주 그럼", score: 74, size: "h-9 w-9 sm:h-10 sm:w-10" },
  { label: "완전 내 얘기", score: 90, size: "h-11 w-11 sm:h-12 sm:w-12" },
];

function computeScores(questions: QuestionItem[], answers: Record<string, number>): SurveyScores {
  const sums: Record<AxisKey, number[]> = { concentration: [], depth: [], intent: [] };
  questions.forEach((item) => {
    const val = answers[item.id];
    if (typeof val === "number") sums[item.axis].push(val);
  });
  const avg = (arr: number[]) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 50);
  return {
    concentration: avg(sums.concentration),
    depth: avg(sums.depth),
    intent: avg(sums.intent),
  };
}

export default function YoutubeMbtiSurvey({
  onComplete,
}: {
  onComplete: (scores: SurveyScores) => void;
}) {
  const [questions, setQuestions] = useState<QuestionItem[]>(BASE_QUESTIONS);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const q = questions[qIndex];
  const progressPct = Math.round(((qIndex + 1) / questions.length) * 100);

  const submitAnswer = (storedScore: number) => {
    const nextAnswers = { ...answers, [q.id]: storedScore };
    setAnswers(nextAnswers);

    if (qIndex < questions.length - 1) {
      setQIndex(qIndex + 1);
      return;
    }

    // 기본 12문항 완료 시 경계선(45~55점) 축에만 적응형 결승 문항 추가
    const hasAddedAdaptive = questions.some((item) => item.kind === "choice" && item.isAdaptive);
    if (!hasAddedAdaptive) {
      const prelim = computeScores(questions, nextAnswers);
      const borderlineAxes = (["concentration", "depth", "intent"] as AxisKey[]).filter(
        (axis) => prelim[axis] >= 45 && prelim[axis] <= 55
      );
      if (borderlineAxes.length > 0) {
        const extra = borderlineAxes.map((axis) => ADAPTIVE_TIEBREAKERS[axis]);
        setQuestions([...questions, ...extra]);
        setQIndex(qIndex + 1);
        return;
      }
    }

    onComplete(computeScores(questions, nextAnswers));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (q.kind === "likert") {
        if (["1", "2", "3", "4", "5", "6"].includes(e.key)) {
          const opt = SCALE_OPTIONS[Number(e.key) - 1];
          if (opt) {
            const finalScore = q.reverse ? 100 - opt.score : opt.score;
            submitAnswer(finalScore);
          }
        }
      } else {
        if (e.key === "1" || e.key.toLowerCase() === "a") {
          submitAnswer(q.optionA.score);
        } else if (e.key === "2" || e.key.toLowerCase() === "b") {
          submitAnswer(q.optionB.score);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="mx-auto max-w-2xl border-2 border-neutral-900 bg-white p-6 shadow-[4px_4px_0px_#111111] sm:p-10">
      <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold text-red-600">{q.axisName}</span>
          <span className="border border-neutral-300 px-1.5 py-0.5 font-mono text-[10px] font-bold text-neutral-600">
            {q.scene}
          </span>
        </div>
        <span className="font-mono text-xs font-black text-neutral-900">
          {String(qIndex + 1).padStart(2, "0")} / {questions.length}
        </span>
      </div>

      <div className="h-1.5 w-full bg-neutral-200">
        <div className="h-full bg-neutral-900 transition-all duration-300" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="my-8 min-h-[100px]">
        <h2 className="text-xl font-black leading-snug text-neutral-950 sm:text-2xl">
          "{q.statement}"
        </h2>
      </div>

      {q.kind === "likert" ? (
        <div className="border-y border-neutral-200 py-7">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {SCALE_OPTIONS.map((opt, idx) => {
              const expectedStored = q.reverse ? 100 - opt.score : opt.score;
              const isSelected = answers[q.id] === expectedStored;
              const isRightSide = idx >= 3;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => submitAnswer(expectedStored)}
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
      ) : (
        <div className="grid gap-3 border-y border-neutral-200 py-6 sm:grid-cols-2">
          {[
            { key: "A", opt: q.optionA },
            { key: "B", opt: q.optionB },
          ].map(({ key, opt }) => {
            const isSelected = answers[q.id] === opt.score;
            return (
              <button
                key={key}
                type="button"
                onClick={() => submitAnswer(opt.score)}
                className={`flex flex-col justify-between border-2 p-5 text-left transition ${
                  isSelected
                    ? "border-red-600 bg-red-50"
                    : "border-neutral-900 bg-white hover:bg-neutral-50"
                }`}
              >
                <div>
                  <span className="inline-block border border-neutral-900 px-1.5 py-0.5 font-mono text-[10px] font-black">
                    OPTION {key}
                  </span>
                  <p className="mt-3 text-base font-black leading-snug text-neutral-950">{opt.label}</p>
                </div>
                <p className="mt-4 font-mono text-xs font-bold text-neutral-500">{opt.sub}</p>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          disabled={qIndex === 0}
          onClick={() => qIndex > 0 && setQIndex(qIndex - 1)}
          className="border border-neutral-300 px-4 py-2 text-xs font-bold text-neutral-700 hover:border-neutral-900 disabled:opacity-40"
        >
          ← 이전 문항
        </button>
        <span className="font-mono text-[11px] text-neutral-400">
          {q.kind === "likert" ? "키보드 1~6 입력 가능" : "키보드 1·2 또는 A·B 선택 가능"}
        </span>
      </div>
    </div>
  );
}
