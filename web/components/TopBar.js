import Icon from "./Icon";
import { TopNav } from "./TabBar";

export default function TopBar() {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">집</div>
        <div className="brand-name">
          집문서
          <span className="brand-sub">계약 서류 쉬운 해설</span>
        </div>
      </div>
      <TopNav />
      <button className="icon-btn" type="button" aria-label="알림 (새 알림 없음)">
        <Icon name="bell" />
      </button>
    </header>
  );
}
