"use client";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, TERMS } from "../../lib/glossary";

export default function GlossaryView() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("전체");
  const [open, setOpen] = useState(null);

  // 결과 화면에서 #용어id 로 들어오면 그 용어를 펼쳐 보여 준다
  useEffect(() => {
    const id = decodeURIComponent((window.location.hash || "").slice(1));
    if (id && TERMS.some((t) => t.id === id)) {
      setOpen(id);
      setTimeout(() => document.getElementById(`t-${id}`)?.scrollIntoView({ block: "center" }), 50);
    }
  }, []);

  const list = useMemo(() => {
    const k = q.trim().replace(/\s/g, "");
    return TERMS.filter((t) => (cat === "전체" || t.cat === cat) &&
      (!k || (t.term + t.plain + t.why).replace(/\s/g, "").includes(k)));
  }, [q, cat]);

  return (
    <>
      <div className="field" style={{ marginTop: 8 }}>
        <label htmlFor="g-q" className="sr-only">용어 찾기</label>
        <input id="g-q" type="search" value={q} placeholder="예) 근저당, 확정일자" onChange={(e) => setQ(e.target.value)} />
      </div>
      <nav className="subnav" aria-label="용어 분류">
        {CATEGORIES.map((c) => (
          <button key={c} type="button" className={cat === c ? "on" : ""} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>
        ))}
      </nav>
      <p className="caption" style={{ margin: "4px 0 0" }}>{list.length}개 · 일반적인 뜻을 쉽게 정리한 참고 자료예요. 법률 자문이 아니에요.</p>
      {list.length === 0 && <div className="card"><p className="small" style={{ margin: 0 }}>찾는 용어가 없어요. 다른 말로 찾아보세요.</p></div>}
      <div className="cols">
        {list.map((t) => (
          <article key={t.id} id={`t-${t.id}`} className={`card term ${open === t.id ? "on" : ""}`}>
            <button type="button" className="finding-head" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}>
              <span className="f-title"><b>{t.term}</b><span className="caption">{t.cat}</span></span>
              <span className="chev" aria-hidden="true">{open === t.id ? "▲" : "▼"}</span>
            </button>
            <p className="small" style={{ margin: "6px 0 0", color: "var(--ink-900)" }}>{t.plain}</p>
            {open === t.id && (
              <div className="finding-body">
                <p className="label">왜 중요해요?</p>
                <p className="small" style={{ margin: 0 }}>{t.why}</p>
                <p className="label">물어볼 질문</p>
                <p className="small" style={{ margin: 0 }}>{t.ask}</p>
              </div>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
