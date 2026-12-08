// 화면 버전 표시: Vercel이 넣어 주는 커밋 번호 앞 7자리 (폰에 예전 화면이 남았는지 확인용)
const nextConfig = {
  env: { NEXT_PUBLIC_BUILD: (process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 7) },
};
export default nextConfig;
