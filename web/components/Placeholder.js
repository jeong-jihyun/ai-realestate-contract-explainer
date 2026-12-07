import Icon from "./Icon";

// 아직 만들지 않은 화면 자리 (단계 표시)
export default function Placeholder({ eyebrow, title, desc, icon, stage }) {
  return (
    <main className="page">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="h1">{title}</h1>
      <div className="card empty">
        <div className="icon-circle"><Icon name={icon} size={26} /></div>
        <p className="body" style={{ margin: "0 0 6px", fontWeight: 700 }}>준비 중인 화면이에요</p>
        <p className="small" style={{ margin: 0 }}>{desc}</p>
        <span className="stage-flag">{stage}단계에서 만들어요</span>
      </div>
    </main>
  );
}
