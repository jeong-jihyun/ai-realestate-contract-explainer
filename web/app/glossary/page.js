import GlossaryView from "./GlossaryView";

export const metadata = { title: "부동산 용어 사전 | 집문서" };

// UI-09 용어 사전
export default function Page() {
  return (
    <main className="page">
      <p className="eyebrow">Glossary</p>
      <h1 className="h1">부동산 용어 사전</h1>
      <GlossaryView />
    </main>
  );
}
