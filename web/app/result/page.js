import ResultBrief from "./ResultBrief";

export const metadata = { title: "분석 결과 | 집문서" };

export default function Page() {
  return (
    <main className="page">
      <p className="eyebrow">Analysis summary</p>
      <h1 className="h1">분석 결과</h1>
      <ResultBrief />
    </main>
  );
}
