"use client";
import { useState } from "react";
import { wonText } from "../../lib/registry";

// 분석 결과를 파일·글로 받기: 인쇄(=PDF로 저장) / 공유·복사
export function reportText(last) {
  const { result: r, input, at, isSample } = last;
  const s = r.summary;
  const L = [];
  L.push(`[집문서 분석 결과] ${new Date(at).toLocaleString("ko-KR")}${isSample ? " (예시 데이터)" : ""}`);
  L.push(`유효 근저당 합계: ${wonText(s.mortgageAmount) || "0원"}`);
  if (s.ratio != null) L.push(`보증금 포함 비율: ${Math.round(s.ratio * 100)}% (근저당+보증금 ${wonText(input.deposit)} ÷ 넣은 집값 ${wonText(input.price)}, 예시 기준 ${Math.round(s.ratioLimit * 100)}%)`);
  L.push("", `확인이 필요한 항목 ${r.findings.length}건`);
  r.findings.forEach((f, i) => L.push(`${i + 1}. [${f.level}] ${f.title} (${f.where}) - ${f.plainLanguage}`, `   물어볼 질문: ${f.question}`));
  if (r.missingClauses) L.push("", `특약에서 빠진 것 같은 내용: ${r.missingClauses.length ? r.missingClauses.join(", ") : "없음"}`);
  if (last.ai?.questions?.length) {
    L.push("", "AI가 정리한 질문(참고)");
    last.ai.questions.forEach((q, i) => L.push(`${i + 1}. [${q.to}] ${q.question}`));
  }
  L.push("", r.disclaimer);
  return L.join("\n");
}

export default function ResultExport({ last }) {
  const [msg, setMsg] = useState("");
  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2500); };

  async function share() {
    const text = reportText(last);
    try {
      if (navigator.share) { await navigator.share({ title: "집문서 분석 결과", text }); return; }
    } catch (e) { if (e?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); flash("결과 글을 복사했어요. 메모·메신저에 붙여 넣으세요."); }
    catch { flash("복사가 막혀 있어요. 'PDF로 저장'을 이용해 주세요."); }
  }

  return (
    <section className="card export no-print" aria-labelledby="ex-title">
      <h2 id="ex-title" className="h2" style={{ fontSize: 16 }}>결과 파일로 받기</h2>
      <p className="caption" style={{ margin: "2px 0 10px" }}>인쇄 창에서 '대상: PDF로 저장'을 고르면 파일로 저장돼요. 서류 원문은 넣지 않고 결과만 담아요.</p>
      <div className="two-btn">
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>PDF로 저장 · 인쇄</button>
        <button type="button" className="btn btn-secondary" onClick={share}>글로 공유 · 복사</button>
      </div>
      {msg && <p className="small" role="status" style={{ margin: "8px 0 0" }}>{msg}</p>}
    </section>
  );
}

// 인쇄할 때만 보이는 전체 보고서
export function PrintReport({ last }) {
  const { result: r, input, at, isSample } = last;
  const s = r.summary;
  return (
    <div className="print-only">
      <h1>집문서 분석 결과{isSample ? " (예시 데이터)" : ""}</h1>
      <p>{new Date(at).toLocaleString("ko-KR")} · 규칙 {r.ruleVersion} · 거래 유형 {input.type || "-"}</p>
      <table>
        <tbody>
          <tr><th>유효 근저당 합계</th><td>{wonText(s.mortgageAmount) || "0원"} (채권최고액, 실제 대출금과 다름)</td></tr>
          <tr><th>보증금</th><td>{wonText(input.deposit)}</td></tr>
          <tr><th>넣은 집값</th><td>{wonText(input.price)}</td></tr>
          <tr><th>보증금 포함 비율</th><td>{s.ratio != null ? `${Math.round(s.ratio * 100)}% (예시 기준 ${Math.round(s.ratioLimit * 100)}%)` : "-"}</td></tr>
          <tr><th>소유자(읽은 값)</th><td>{s.owner || "-"} / 임대인 {input.landlordName || "-"}</td></tr>
        </tbody>
      </table>
      <h2>확인이 필요한 항목 {r.findings.length}건</h2>
      <table>
        <thead><tr><th>수준</th><th>항목·위치</th><th>쉬운 설명 / 물어볼 질문</th></tr></thead>
        <tbody>
          {r.findings.map((f) => (
            <tr key={f.code + f.where}><td>{f.level}</td><td>{f.title}<br />{f.where}</td><td>{f.plainLanguage}<br />→ {f.question}</td></tr>
          ))}
        </tbody>
      </table>
      {r.missingClauses && <p><b>특약에서 빠진 것 같은 내용:</b> {r.missingClauses.length ? r.missingClauses.join(", ") : "없음"}</p>}
      {last.ai && (
        <>
          <h2>AI 참고 설명</h2>
          <p>{last.ai.overview}</p>
          {last.ai.questions?.length > 0 && <ol>{last.ai.questions.map((q, i) => <li key={i}>[{q.to}] {q.question}</li>)}</ol>}
          {last.ai.clauses?.length > 0 && <ul>{last.ai.clauses.map((c, i) => <li key={i}>{c.topic}: {c.example}</li>)}</ul>}
          <p>{last.ai.notice}</p>
        </>
      )}
      <p className="pr-disc">{r.disclaimer}</p>
      <ul>{r.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
    </div>
  );
}
