"use client";

import React, { useState } from "react";
import Script from "next/script";
import { analyzeOAuthData, FactCheckResult } from "@/utils/youtubeAnalyzer";

declare global {
  interface Window {
    google?: any;
  }
}

function isShortDuration(isoDuration?: string): boolean {
  if (!isoDuration) return false;
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return false;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0) <= 60;
}

export default function GoogleOAuthFactCheck({
  label = "Google 로그인으로 통합 분석 시작 →",
  className,
  onAuthStart,
  onComplete,
}: {
  label?: string;
  className?: string;
  onAuthStart?: () => void;
  onComplete: (result: FactCheckResult) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = () => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || !window.google?.accounts?.oauth2) {
      setError("Google 로그인 모듈을 불러오는 중입니다. 잠시 후 다시 눌러주세요.");
      return;
    }

    setError(null);
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "https://www.googleapis.com/auth/youtube.readonly",
      callback: async (tokenResponse: { access_token?: string; error?: string }) => {
        if (tokenResponse.error || !tokenResponse.access_token) {
          setError("Google 로그인 승인이 취소되었거나 실패했어요.");
          return;
        }

        // 권한 승인 즉시 설문 화면으로 전환하고, 데이터는 백그라운드에서 수집
        onAuthStart?.();
        setLoading(true);

        try {
          const headers = { Authorization: `Bearer ${tokenResponse.access_token}` };
          const [subRes, likeRes, plRes] = await Promise.all([
            fetch("https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&maxResults=50", { headers }),
            fetch("https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,topicDetails&myRating=like&maxResults=50", { headers }),
            fetch("https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&mine=true&maxResults=25", { headers }),
          ]);

          const subJson = await subRes.json();
          const likeJson = await likeRes.json();
          const plJson = await plRes.json();

          const channelIds = (subJson.items || [])
            .map((s: any) => s?.snippet?.resourceId?.channelId)
            .filter(Boolean)
            .slice(0, 50)
            .join(",");

          const topicMap: Record<string, string[]> = {};
          if (channelIds) {
            const chRes = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=topicDetails&id=${channelIds}`, { headers });
            const chJson = await chRes.json();
            for (const ch of chJson.items || []) {
              topicMap[ch.id] = ch?.topicDetails?.topicCategories || [];
            }
          }

          const playlistItems = plJson.items || [];
          const topPlaylists = playlistItems.slice(0, 2);
          const plVideoIds: string[] = [];

          if (topPlaylists.length > 0) {
            const plDetailResponses = await Promise.all(
              topPlaylists.map((pl: any) =>
                fetch(
                  `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${pl.id}&maxResults=25`,
                  { headers }
                ).then((r) => r.json())
              )
            );
            for (const plData of plDetailResponses) {
              for (const item of plData.items || []) {
                const vidId = item?.contentDetails?.videoId;
                if (vidId) plVideoIds.push(vidId);
              }
            }
          }

          let playlistVideos: any[] = [];
          if (plVideoIds.length > 0) {
            const uniqueIds = Array.from(new Set(plVideoIds)).slice(0, 50).join(",");
            const plVidRes = await fetch(
              `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,topicDetails&id=${uniqueIds}`,
              { headers }
            );
            const plVidJson = await plVidRes.json();
            playlistVideos = (plVidJson.items || []).map((item: any) => ({
              ...item,
              is_short: isShortDuration(item?.contentDetails?.duration),
              topic_categories: item?.topicDetails?.topicCategories || [],
            }));
          }

          const enrichedSubs = (subJson.items || []).map((s: any) => ({
            ...s,
            topic_categories: topicMap[s?.snippet?.resourceId?.channelId] || [],
          }));
          const enrichedLikes = (likeJson.items || []).map((item: any) => ({
            ...item,
            is_short: isShortDuration(item?.contentDetails?.duration),
            topic_categories: item?.topicDetails?.topicCategories || [],
          }));

          onComplete(analyzeOAuthData(enrichedSubs, enrichedLikes, playlistItems, playlistVideos));
        } catch (err) {
          setError("유튜브 데이터를 분석하는 중 오류가 발생했어요.");
        } finally {
          setLoading(false);
        }
      },
    });

    tokenClient.requestAccessToken();
  };

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={handleLogin}
          disabled={loading}
          className={
            className ||
            "border border-neutral-900 bg-neutral-900 px-6 py-3.5 text-sm font-black text-white hover:bg-neutral-800 disabled:opacity-50 transition"
          }
        >
          {loading ? "유튜브 데이터 불러오는 중..." : label}
        </button>
        {error && <p className="text-xs font-medium text-red-600">{error}</p>}
      </div>
    </>
  );
}
