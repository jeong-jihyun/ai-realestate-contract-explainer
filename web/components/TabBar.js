"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";

export const TABS = [
  { href: "/", label: "홈", icon: "home" },
  { href: "/analyze", label: "분석", icon: "plus" },
  { href: "/result", label: "결과", icon: "result" },
  { href: "/glossary", label: "용어", icon: "book" },
  { href: "/me", label: "내 정보", icon: "user" },
];

export default function TabBar() {
  const path = usePathname() || "/";
  return (
    <nav className="tabbar" aria-label="주요 메뉴">
      {TABS.map((t) => {
        const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className="tab" aria-current={on ? "page" : undefined}>
            <span className="tab-ico"><Icon name={t.icon} /></span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

// PC(1024px 이상)에서 상단 헤더 안에 보이는 메뉴
export function TopNav() {
  const path = usePathname() || "/";
  return (
    <nav className="topnav" aria-label="주요 메뉴">
      {TABS.map((t) => {
        const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className="topnav-item" aria-current={on ? "page" : undefined}>
            <Icon name={t.icon} size={18} />{t.label}
          </Link>
        );
      })}
    </nav>
  );
}
