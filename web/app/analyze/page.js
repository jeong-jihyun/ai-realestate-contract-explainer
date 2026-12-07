import AnalyzeFlow from "./AnalyzeFlow";

export const metadata = { title: "검토할 서류를 추가하세요 | 집문서" };

// UI-02 서류 추가 → UI-03 거래 조건
export default function Page() {
  return (
    <main className="page">
      <p className="eyebrow">New analysis</p>
      <h1 className="h1">검토할 서류를 추가하세요</h1>
      <AnalyzeFlow />
    </main>
  );
}
