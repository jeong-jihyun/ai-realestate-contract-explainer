import MeView from "./MeView";

export const metadata = { title: "내 정보 | 집문서" };

// UI-10 분석 기록·설정
export default function Page() {
  return (
    <main className="page">
      <p className="eyebrow">My info</p>
      <h1 className="h1">내 정보</h1>
      <MeView />
    </main>
  );
}
