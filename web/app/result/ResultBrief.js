"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "../../components/Icon";
import { loadLast } from "../../lib/store";
import { wonText } from "../../lib/registry";

const BADGE = { "very-high": "badge-very-high", high: "badge-high", medium: "badge-medium", reference: "badge-reference" };

// 3단계 임시 결과 요약 (자세한 결과 화면은 5단계)
export default function ResultBrief() {
  const [last, setLast] = useState(undefined);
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
  return (
    <>
      {isSample && <span className="demo-label">예시 데이터</span>}
      <p className="caption" style={{ margin: "4px 0 0" }}>{new Date(at).toLocaleString("ko-KR")} 분석 · 규칙 {r.ruleVersion}</p>
      <section className="card">
        <div className="stat-grid">
          <div className="stat"><span className="caption">유효 근저당 합계</span><span className="numeric">{s.mortgageAmount ? wonText(s.mortgageAmount) : "0원"}</span></div>
          <div className="stat"><span className="caption">보증금 포함 비율</span><span className="numeric">{s.ratio != null ? `${Math.round(s.ratio * 100)}%` : "-"}</span></div>
        </div>
        <p className="caption" style={{ margin: "10px 0 0" }}>
          (근저당 {wonText(s.mortgageAmount) || "0원"} + 보증금 {wonText(input.deposit)}) ÷ 집값 {wonText(input.price)} · 채권최고액은 실제 남은 대출금과 달라요.
        </p>
      </section>
      <section className="card">
        <h2 className="h2" style={{ fontSize: 16 }}>확인이 필요한 항목 {r.findings.length}건</h2>
        {r.findings.length === 0 && <p className="small">{r.noHitNote}</p>}
        <ul className="brief-list">
          {r.findings.map((f) => (
            <li key={f.code + f.where}>
              <span className={`badge ${BADGE[f.severity]}`}>{f.level}</span>
              <b>{f.title}</b> <span className="caption">{f.where}</span>
            </li>
          ))}
        </ul>
        {r.missingClauses?.length > 0 && (
          <p className="small" style={{ margin: "10px 0 0" }}>특약에서 빠진 것 같은 내용: {r.missingClauses.join(", ")}</p>
        )}
      </section>
      <div className="disclaimer" role="note"><b>꼭 읽어 주세요</b>{r.disclaimer}</div>
      <div className="card empty" style={{ marginTop: 12 }}>
        <p className="small" style={{ margin: 0 }}>항목별 쉬운 설명·원문 위치·확인 질문, 특약 점검 화면은</p>
        <span className="stage-flag">5단계에서 만들어요</span>
      </div>
      <Link href="/analyze" className="btn btn-secondary" style={{ marginTop: 12 }}>입력 고쳐서 다시 분석</Link>
    </>
  );
}
