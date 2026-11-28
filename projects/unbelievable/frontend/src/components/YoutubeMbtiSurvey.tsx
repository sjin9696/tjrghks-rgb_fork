"use client";

import React, { useState } from "react";

export interface SurveyScores {
  concentration: number;
  depth: number;
  intent: number;
}

const QUESTIONS = [
  {
    axis: "concentration" as const,
    axisName: "AXIS 01 · 취향 편식도",
    title: "밥 먹을 때 틀어놓을 '밥친구 영상'이 당장 안 보일 때 나는?",
    options: [
      { label: "홈 화면 맨 위에 뜬 전혀 처음 보는 채널 영상이라도 일단 튼다", score: 15 },
      { label: "적당히 볼만해 보이는 새로운 주제를 골라 틀어본다", score: 38 },
      { label: "구독 탭을 뒤져서라도 익숙한 유튜버의 안 본 영상을 찾아낸다", score: 62 },
      { label: "새 영상이 없으면 아예 예전에 재밌게 봤던 최애 영상을 또 튼다", score: 85 },
    ],
  },
  {
    axis: "concentration" as const,
    axisName: "AXIS 01 · 취향 편식도",
    title: "알고리즘이 갑자기 내 취향이 아닌 이상한 분야 영상을 띄우기 시작했다!",
    options: [
      { label: "오히려 좋아! 신기해서 구경하다가 새로운 세계에 입덕하기도 한다", score: 15 },
      { label: "제목이 재밌으면 한두 개쯤은 눌러보고 넘어간다", score: 38 },
      { label: "무시하고 스크롤을 내려서 원래 내가 보던 분야만 골라 본다", score: 62 },
      { label: "내 알고리즘 오염된다고 점 세 개 눌러서 '관심 없음' 처리한다", score: 85 },
    ],
  },
  {
    axis: "concentration" as const,
    axisName: "AXIS 01 · 취향 편식도",
    title: "최근 2주간 내 시청 기록을 쭉 훑어보면 어떤 모습일까?",
    options: [
      { label: "시사·예능·과학·동물·브이로그 등 정체성을 알 수 없는 잡탕이다", score: 15 },
      { label: "여러 분야가 섞여 있지만 요즘 꽂힌 주제 2~3개가 조금 더 많다", score: 38 },
      { label: "대부분 비슷한 결의 채널들이고 가끔 딴 길로 새는 정도다", score: 62 },
      { label: "누가 봐도 '이 사람 딱 이 분야만 파네' 싶을 만큼 한 색깔이다", score: 85 },
    ],
  },
  {
    axis: "depth" as const,
    axisName: "AXIS 02 · 시청 호흡",
    title: "궁금한 영화/사건에 대해 '3분 핵심 요약'과 '45분 심층 해설'이 나란히 떴다.",
    options: [
      { label: "당연히 3분 요약(또는 1분 쇼츠)으로 핵심만 먹고 빠르게 빠진다", score: 15 },
      { label: "일단 3분 요약을 보고, 진짜 궁금할 때만 긴 영상을 본다", score: 38 },
      { label: "요약본은 감질나서 45분 심층 해설을 1.5배속으로라도 본다", score: 62 },
      { label: "짧은 요약은 성에 안 찬다. 45분 풀버전을 정속으로 끝까지 판다", score: 85 },
    ],
  },
  {
    axis: "depth" as const,
    axisName: "AXIS 02 · 시청 호흡",
    title: "새벽 1시, 잠들기 직전 침대에 누워 유튜브를 켰을 때 내 손가락은?",
    options: [
      { label: "쇼츠 탭에서 엄지가 멈추질 않아 1시간째 위아래로 넘기고 있다", score: 15 },
      { label: "쇼츠 몇 개 넘기다가 알고리즘이 준 5~10분짜리 클립을 본다", score: 38 },
      { label: "20분 이상 긴 영상 하나를 골라서 백색소음처럼 틀어놓는다", score: 62 },
      { label: "1시간짜리 팟캐스트·게임 실황·다큐멘터리를 진득하게 정주행한다", score: 85 },
    ],
  },
  {
    axis: "depth" as const,
    axisName: "AXIS 02 · 시청 호흡",
    title: "영상 인트로가 지루하게 15초 이상 끌릴 때 나의 참을성 한계는?",
    options: [
      { label: "5초도 못 기다리고 바로 뒤로 가기 눌러서 다른 쇼츠로 간다", score: 15 },
      { label: "손가락으로 10초씩 연타 스킵해서 본론 나올 때까지 넘긴다", score: 38 },
      { label: "배속(1.5배)을 걸어서 인트로를 빠르게 통과한 뒤 본론을 본다", score: 62 },
      { label: "빌드업이겠거니 하고 스킵 없이 처음부터 끝까지 차분히 본다", score: 85 },
    ],
  },
  {
    axis: "intent" as const,
    axisName: "AXIS 03 · 시청 주도권",
    title: "원래 '파스타 레시피'를 찾으려고 유튜브를 켰다. 20분 뒤 내 화면은?",
    options: [
      { label: "레시피는 까먹고 전혀 상관없는 강아지·예능 추천 영상을 5개째 보는 중", score: 15 },
      { label: "레시피는 대충 찾았는데 밑에 뜬 먹방 추천을 타고 딴 길로 샜다", score: 38 },
      { label: "레시피 영상 2~3개 비교해 보고 관련 요리 팁 하나 정도 더 봤다", score: 62 },
      { label: "필요한 레시피 부분만 딱 확인하고 미련 없이 유튜브 앱을 껐다", score: 85 },
    ],
  },
  {
    axis: "intent" as const,
    axisName: "AXIS 03 · 시청 주도권",
    title: "유튜브 앱을 실행한 직후, 첫 3초 안에 내 손이 가장 먼저 가는 곳은?",
    options: [
      { label: "홈 피드 첫 화면에 알고리즘이 대령한 썸네일 바로 클릭", score: 15 },
      { label: "일단 아래 쇼츠 탭부터 눌러서 오늘 뭐가 뜨나 구경", score: 38 },
      { label: "구독 탭으로 이동해서 내가 팔로우한 채널 새 영상부터 확인", score: 62 },
      { label: "상단 돋보기(검색창)를 눌러 내가 보고 싶은 키워드 직접 입력", score: 85 },
    ],
  },
  {
    axis: "intent" as const,
    axisName: "AXIS 03 · 시청 주도권",
    title: "남들이 다 본다는 화제의 영상, 나도 찾아보게 될까?",
    options: [
      { label: "알고리즘이 내 홈 화면에 띄워주면 보고, 안 뜨면 안 본다", score: 15 },
      { label: "실시간 인기 탭이나 추천에 여러 번 보이면 그제야 눌러본다", score: 38 },
      { label: "친구들이 얘기하면 궁금해서 검색창에 쳐서라도 확인해 본다", score: 62 },
      { label: "유행과 상관없이 내가 필요한 정보와 취향만 직접 검색해서 본다", score: 85 },
    ],
  },
];

export default function YoutubeMbtiSurvey({
  onComplete,
}: {
  onComplete: (scores: SurveyScores) => void;
}) {
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(QUESTIONS.length).fill(null));

  const q = QUESTIONS[qIndex];
  const progressPct = Math.round(((qIndex + 1) / QUESTIONS.length) * 100);

  const handleSelect = (score: number) => {
    const next = [...answers];
    next[qIndex] = score;
    setAnswers(next);

    if (qIndex < QUESTIONS.length - 1) {
      setQIndex(qIndex + 1);
      return;
    }

    const sums: Record<keyof SurveyScores, number[]> = { concentration: [], depth: [], intent: [] };
    QUESTIONS.forEach((item, idx) => {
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

  return (
    <div className="mx-auto max-w-2xl border border-neutral-900 bg-white p-6 sm:p-8">
      <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3">
        <span className="font-mono text-xs font-bold text-red-600">{q.axisName}</span>
        <span className="font-mono text-xs font-bold text-neutral-900">
          {String(qIndex + 1).padStart(2, "0")} / 09
        </span>
      </div>
      <div className="h-1.5 w-full bg-neutral-200">
        <div className="h-full bg-neutral-900 transition-all" style={{ width: `${progressPct}%` }} />
      </div>

      <h2 className="mt-6 text-xl font-black leading-snug text-neutral-950 sm:text-2xl">{q.title}</h2>
      <div className="mt-6 space-y-2.5">
        {q.options.map((opt, idx) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => handleSelect(opt.score)}
            className="flex w-full items-center justify-between border border-neutral-900 bg-white px-4 py-3.5 text-left text-sm font-bold text-neutral-900 hover:bg-neutral-900 hover:text-white transition"
          >
            <span>{opt.label}</span>
            <span className="ml-3 font-mono text-xs opacity-60">{idx + 1}</span>
          </button>
        ))}
      </div>

      {qIndex > 0 && (
        <button
          type="button"
          onClick={() => setQIndex(qIndex - 1)}
          className="mt-6 border border-neutral-300 px-4 py-2 text-xs font-bold text-neutral-700 hover:border-neutral-900"
        >
          ← 이전 문항
        </button>
      )}
    </div>
  );
}
