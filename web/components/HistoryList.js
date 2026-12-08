"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { loadHistory, openFromHistory, removeHistory } from "../lib/store";
import { wonText } from "../lib/registry";

const LEVEL = { review_required: ["검토 필요", "badge-high"], check: ["확인 권장", "badge-medium"], no_rule_hit: ["규칙 해당 없음", "badge-reference"] };

// 분석 기록 목록 (이 기기에만 저장). limit가 있으면 홈의 '최근 분석'용.
export default function HistoryList({ limit, editable = false, onChange }) {
  const router = useRouter();
  const [list, setList] = useState(null);
  useEffect(() => { setList(loadHistory()); }, []);

  if (list === null) return <div className="card" aria-busy="true"><p className="small" style={{ margin: 0 }}>불러오는 중…</p></div>;
  if (list.length === 0) {
    return (
      <div className="card empty">
        <div className="icon-circle"><Icon name="doc" size={26} /></div>
        <p className="small" style={{ margin: 0 }}>아직 분석한 서류가 없어요.<br />분석 기록은 이 기기에만 저장돼요.</p>
      </div>
    );
  }
  const items = limit ? list.slice(0, limit) : list;
  const open = (h) => { openFromHistory(h); router.push("/result"); };
  const del = (h) => {
    if (!window.confirm("이 분석 기록을 지울까요? 지우면 되돌릴 수 없어요.")) return;
    const next = removeHistory(h.at); setList(next); onChange?.(next);
  };

  return (
    <ul className="history">
      {items.map((h) => {
        const s = h.result.summary;
        const [lv, cls] = LEVEL[s.level] || LEVEL.check;
        return (
          <li key={h.at} className="card hist-item">
            <button type="button" className="hist-open" onClick={() => open(h)}>
              <span className="hist-top">
                <span className={`badge ${cls}`}>{lv}</span>
                {h.isSample && <span className="demo-label">예시</span>}
                <span className="caption">{new Date(h.at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
              </span>
              <b className="body">소유자 {s.owner || "확인 불가"} · 보증금 {wonText(h.input.deposit) || "-"}</b>
              <span className="small">근저당 {wonText(s.mortgageAmount) || "0원"} · 비율 {s.ratio != null ? `${Math.round(s.ratio * 100)}%` : "-"} · 확인 항목 {h.result.findings.length}건{h.ai ? " · AI 해설 있음" : ""}</span>
            </button>
            {editable && <button type="button" className="chip-btn ghost hist-del" onClick={() => del(h)} aria-label={`${new Date(h.at).toLocaleString("ko-KR")} 기록 지우기`}>지우기</button>}
          </li>
        );
      })}
      {limit && list.length > limit && <li><Link href="/me" className="link-btn">기록 {list.length}건 모두 보기</Link></li>}
    </ul>
  );
}
