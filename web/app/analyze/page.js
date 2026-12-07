import ServerTest from "./ServerTest";
import ServerStatus from "../../components/ServerStatus";
import Icon from "../../components/Icon";

export const metadata = { title: "검토할 서류를 추가하세요 | 집문서" };

export default function Page() {
  return (
    <main className="page">
      <p className="eyebrow">Step 01 / Documents</p>
      <h1 className="h1">검토할 서류를 추가하세요</h1>
      <ServerStatus />
      <ServerTest />
      <div className="card empty">
        <div className="icon-circle"><Icon name="plus" size={26} /></div>
        <p className="body" style={{ margin: "0 0 6px", fontWeight: 700 }}>서류 넣기 화면은 준비 중이에요</p>
        <p className="small" style={{ margin: 0 }}>등기부·특약 붙여넣기와 거래 조건 입력이 들어올 자리예요.</p>
        <span className="stage-flag">3단계에서 만들어요</span>
      </div>
    </main>
  );
}
