"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "../../components/Icon";
import AiPanel from "./AiPanel";
import ResultExport, { PrintReport } from "./ResultExport";
import { loadLast, patchLast } from "../../lib/store";
import { preview, wonText } from "../../lib/registry";
import { FINDING_TERM } from "../../lib/glossary";

const BADGE = { "very-high": "badge-very-high", high: "badge-high", medium: "badge-medium", reference: "badge-reference" };
const STATUS = {
  review_required: { label: "검토 필요", cls: "badge-high", title: "거래 전 추가 확인을 권해요" },
  check: { label: "확인 권장", cls: "badge-medium", title: "몇 가지 확인할 항목이 있어요" },
  no_rule_hit: { label: "규칙 해당 없음", cls: "badge-reference", title: "규칙에 걸린 항목이 없어요" },
};
const CLAUSES = [
  ["보증금 반환", "계약이 끝나면 보증금을 언제·어떻게 돌려받는지"],
  ["전입신고·확정일자", "전입신고·확정일자로 내 보증금 순위를 지키는 내용"],
  ["근저당 말소·유지 조건", "기존 근저당을 잔금 때 갚고 말소하는지, 새로 빚을 잡지 않는지"],
  ["잔금일 권리 유지", "잔금일까지 등기부 상태를 지금처럼 유지하는지"],
];
const TABS = [["summary", "요약"], ["detail", "권리 상세"], ["clause", "특약 점검"], ["ai", "AI 해설"]];

export default function ResultView() {
  const [last, setLast] = useState(undefined);
  const [tab, setTab] = useState("summary");
  const [open, setOpen] = useState({});
  useEffect(() => { setLast(loadLast()); }, []);

  if (last === undefined) return null;
  if (!last) {
    return (
      <div className="card empty">
        <div className="icon-circle"><Icon name="result" size={26} /></div>
        <p className="small" style={{ margin: "0 0 12px" }}>아직 분석한 결과가 없어요.</p>
        <Link href="/analyze" className="btn btn-primary">분석 시작하기</Link>
      </div>
    );
  }

  const { result: r, input, isSample, at } = last;
  const s = r.summary;
  const st = STATUS[s.level] || STATUS.check;
  const acked = last.acked || {};
  const toggleAck = (k) => setLast(patchLast({ acked: { ...acked, [k]: !acked[k] } }));
  const ratioPct = s.ratio != null ? Math.round(s.ratio * 100) : null;
  const limitPct = Math.round((s.ratioLimit || 0.7) * 100);
  const entryText = (where) => {
    const m = where.match(/^(갑구|을구) (\S+)번$/);
    if (!m) return null;
    const list = r.entries?.[m[1] === "갑구" ? "gap" : "eul"] || [];
    return list.find((e) => e.no === m[2])?.text || null;
  };
  const history = preview(input.registryText || "");
  const cancelled = history.found ? [...history.gap.map((e) => ["갑구", e]), ...history.eul.map((e) => ["을구", e])].filter(([, e]) => e.cancelled) : [];
  const ackCount = r.findings.filter((f) => acked[f.code + f.where]).length;

  return (
    <>
    <div className="screen-only">
      <div className="result-meta">
        {isSample && <span className="demo-label">예시 데이터</span>}
        <span className="caption">{new Date(at).toLocaleString("ko-KR")} 분석 · 규칙 {r.ruleVersion}</span>
      </div>

      <nav className="subnav" aria-label="결과 보기">
        {TABS.map(([k, t]) => (
          <button key={k} type="button" className={tab === k ? "on" : ""} aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>
        ))}
      </nav>

      {tab === "summary" && (
        <div className="cols">
          <div>
          <section className="card">
            <span className={`badge ${st.cls}`}>{st.label}</span>
            <h2 className="h2" style={{ margin: "10px 0 2px" }}>{st.title}</h2>
            <p className="caption" style={{ margin: 0 }}>안전 여부를 정하는 결과가 아니에요. 확인할 순서를 알려 드려요.</p>
            <div className="stat-grid" style={{ marginTop: 14 }}>
              <div className="stat"><span className="caption">유효 근저당 합계</span><span className="numeric">{s.mortgageAmount ? wonText(s.mortgageAmount) : "0원"}</span></div>
              <div className="stat"><span className="caption">보증금 포함 비율</span><span className="numeric">{ratioPct != null ? `${ratioPct}%` : "-"}</span></div>
            </div>
            {ratioPct != null && (
              <div className="ratio" aria-label={`보증금 포함 비율 ${ratioPct}%, 예시 기준 ${limitPct}%`}>
                <div className="ratio-bar"><span className={s.ratioWarn ? "warn" : ""} style={{ width: `${Math.min(100, ratioPct)}%` }} /><i style={{ left: `${limitPct}%` }} /></div>
                <div className="ratio-scale caption"><span>0%</span><span style={{ left: `${limitPct}%` }}>기준 {limitPct}%</span><span>100%</span></div>
              </div>
            )}
            <p className="caption" style={{ margin: "10px 0 0" }}>
              계산: (근저당 {wonText(s.mortgageAmount) || "0원"} + 보증금 {wonText(input.deposit)}) ÷ 넣은 집값 {wonText(input.price)}. {limitPct}%는 전문가 검토 전 예시 기준이고, 채권최고액은 실제 남은 대출금과 달라요.
            </p>
          </section>
          <section className="card counts">
            {[["very-high", "매우 높음"], ["high", "높음"], ["medium", "중간"], ["reference", "참고"]].map(([k, t]) => (
              <div key={k}><span className={`badge ${BADGE[k]}`}>{t}</span><b className="numeric">{s.counts?.[k] ?? 0}</b></div>
            ))}
          </section>
          </div>
          <div>
          <div className="section-head" style={{ marginTop: 12 }}><h2 className="h2">우선 확인 항목</h2>
            <button type="button" className="link-btn" onClick={() => setTab("detail")}>전체 {r.findings.length}건 보기</button></div>
          {r.findings.length === 0 && <div className="card"><p className="small" style={{ margin: 0 }}>{r.noHitNote}</p></div>}
          {r.findings.slice(0, 3).map((f) => (
            <button key={f.code + f.where} type="button" className="card finding-mini" onClick={() => { setTab("detail"); setOpen({ [f.code + f.where]: true }); }}>
              <span className={`badge ${BADGE[f.severity]}`}>{f.level} · {f.where}</span>
              <b className="body">{f.title}</b>
              <span className="small">{f.plainLanguage}</span>
            </button>
          ))}

          <button type="button" className="card ai-teaser" onClick={() => setTab("ai")}>
            <b>AI 쉬운 해설 받기</b>
            <span className="small">항목별 풀이·물어볼 질문·특약 예시 문장 (동의한 경우에만)</span>
          </button>
          </div>
        </div>
      )}

      {tab === "detail" && (
        <>
          <p className="small" style={{ margin: "4px 0 8px" }}>확인한 항목 {ackCount}/{r.findings.length} · 체크는 이 기기에만 저장돼요. 체크해도 법률 판단을 대신하지 않아요.</p>
          <div className="cols">
          {r.findings.map((f) => {
            const k = f.code + f.where;
            const src = entryText(f.where);
            const isOpen = !!open[k];
            return (
              <article key={k} className={`card finding ${acked[k] ? "acked" : ""}`}>
                <button type="button" className="finding-head" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [k]: !o[k] }))}>
                  <span className={`badge ${BADGE[f.severity]}`}>{f.level}</span>
                  <span className="f-title"><b>{f.title}</b><span className="caption">{f.where}</span></span>
                  <span className="chev" aria-hidden="true">{isOpen ? "▲" : "▼"}</span>
                </button>
                <p className="small" style={{ margin: "8px 0 0", color: "var(--ink-900)" }}>{f.plainLanguage}</p>
                {isOpen && (
                  <div className="finding-body">
                    <p className="label">원문에서 확인</p>
                    <p className="source">{src || "전체 계산 결과라 특정 원문 줄이 없어요."}</p>
                    <p className="label">물어볼 질문</p>
                    <p className="small" style={{ margin: 0 }}>{f.question}</p>
                    {FINDING_TERM[f.title] && <Link href={`/glossary#${FINDING_TERM[f.title]}`} className="link-btn" style={{ paddingLeft: 0 }}>용어 사전에서 '{f.title}' 쉽게 보기 →</Link>}
                    <p className="caption" style={{ margin: "8px 0 0" }}>규칙 {f.code} · 규칙에 맞춰 찾은 것이라 놓치거나 잘못 볼 수 있어요.</p>
                  </div>
                )}
                <label className="check" style={{ marginTop: 10 }}>
                  <input type="checkbox" checked={!!acked[k]} onChange={() => toggleAck(k)} />
                  <span>확인했어요</span>
                </label>
              </article>
            );
          })}
          {cancelled.length > 0 && (
            <section className="card span2">
              <h2 className="h2" style={{ fontSize: 16 }}>말소 이력 ({cancelled.length})</h2>
              <p className="caption" style={{ margin: "2px 0 8px" }}>지워진 권리라 합계에서 뺐어요. 이력은 숨기지 않고 보여 드려요.</p>
              <ul className="entry-list">
                {cancelled.map(([sec, e]) => (
                  <li key={sec + e.no} className="cancelled"><span className="no">{sec} {e.no}</span><span className="tx">{e.text}</span><span className="tag">말소</span></li>
                ))}
              </ul>
            </section>
          )}
          </div>
        </>
      )}

      {tab === "clause" && (
        <section className="card clause-card">
          <h2 className="h2" style={{ fontSize: 16 }}>계약서 특약 점검</h2>
          {r.missingClauses == null ? (
            <p className="small">계약서 특약을 넣지 않아 점검하지 않았어요. <Link href="/analyze" style={{ color: "var(--brand-700)", fontWeight: 700 }}>특약 넣고 다시 분석</Link></p>
          ) : (
            <ul className="clause-list">
              {CLAUSES.map(([name, desc]) => {
                const miss = r.missingClauses.includes(name);
                return (
                  <li key={name} className={miss ? "miss" : "ok"}>
                    <span className={`badge ${miss ? "badge-high" : "badge-reference"}`}>{miss ? "빠진 것 같아요" : "문구 있음"}</span>
                    <b>{name}</b>
                    <span className="small">{desc}</span>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="caption" style={{ margin: "10px 0 0" }}>정해진 문구를 찾는 방식이라 법적으로 꼭 필요한 조항인지 판단하지 않아요. 표현이 달라서 못 찾을 수도 있어요.</p>
          <button type="button" className="btn btn-secondary" style={{ marginTop: 12 }} onClick={() => setTab("ai")}>AI로 특약 예시 문장 받기</button>
        </section>
      )}

      {tab === "ai" && <div className="cols"><AiPanel last={last} onChange={setLast} /></div>}

      <div className="cols" style={{ marginTop: 12 }}>
        <ResultExport last={last} />
        <div>
          <div className="disclaimer" role="note"><b>꼭 읽어 주세요</b>{r.disclaimer}
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{r.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
          </div>
          <Link href="/analyze" className="btn btn-secondary" style={{ marginTop: 12 }}>입력 고쳐서 다시 분석</Link>
        </div>
      </div>
    </div>
    <PrintReport last={last} />
    </>
  );
}
