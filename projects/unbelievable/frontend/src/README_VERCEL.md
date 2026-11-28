# Unbelievable — Vercel 단독 배포 가이드 (백엔드 없이 5분 오픈)

## 1. 파일 적용
압축을 푼 뒤 기존 `frontend/` 폴더에 덮어쓰기(또는 병합) 하세요.
- `src/data/personaCatalog.ts`
- `src/utils/youtubeAnalyzer.ts`
- `src/components/YoutubeMbtiSurvey.tsx`
- `src/components/GoogleOAuthFactCheck.tsx`
- `src/app/page.tsx`

## 2. 로컬 확인 (선택)
`frontend/.env.local` 파일에 아래 환경변수를 넣고 `npm run dev`로 확인합니다.
```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=775448974517-f5scip4tatb9ufi59pl4r4037har5b7d.apps.googleusercontent.com
```

## 3. Vercel 무료 배포
1. GitHub 저장소에 푸시합니다.
2. [Vercel](https://vercel.com/)에서 저장소 Import 시 **Root Directory**를 `projects/unbelievable/frontend`로 지정합니다.
3. **Environment Variables**에 `NEXT_PUBLIC_GOOGLE_CLIENT_ID`를 추가하고 **Deploy**를 누릅니다.
4. 배포 완료 후 생성된 `https://xxxx.vercel.app` 주소를 Google Cloud Console의 **`승인된 JavaScript 원본`**에 추가하고 **저장**하면 완료!
