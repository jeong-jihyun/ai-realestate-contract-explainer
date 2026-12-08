import { TopNav } from "./TabBar";

export default function TopBar() {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 36 36" width="36" height="36" ><rect width="36" height="36" rx="11" fill="#1f2d52"/><path d="M10 7h11l6 6v15a1.5 1.5 0 0 1-1.5 1.5h-15.5A1.5 1.5 0 0 1 8.5 28V8.5A1.5 1.5 0 0 1 10 7z" fill="#fffdf6"/><path d="M21 7v4.5a1.5 1.5 0 0 0 1.5 1.5H27z" fill="#ece3c8"/><path d="M12 12h6M12 15.5h9" stroke="#9aa6c2" strokeWidth="1.6" strokeLinecap="round"/><path d="M16.5 25.5v-4.3l5.5-4.4 5.5 4.4v4.3a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z" fill="#f6c94a" stroke="#1f2d52" strokeWidth="1.4" strokeLinejoin="round"/><rect x="20.6" y="22.3" width="2.8" height="4.2" rx=".6" fill="#1f2d52"/></svg></span>
        <div className="brand-name">
          집문서
          <span className="brand-sub">계약 서류 쉬운 해설</span>
        </div>
      </div>
      <TopNav />
    </header>
  );
}
