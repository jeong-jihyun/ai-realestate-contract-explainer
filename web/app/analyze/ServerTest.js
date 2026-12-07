"use client";
import { useState } from "react";
import { analyze } from "../../lib/api";
import { SAMPLE_CONTRACT, SAMPLE_PROPERTY, SAMPLE_REGISTRY } from "../../lib/sample";

const won = (n) => (n >= 10000 ? `${(n / 10000).toLocaleString("ko-KR")}만 원` : `${n.toLocaleString("ko-KR")}원`);

// 2단계 확인용: 예시 서류로 서버 분석을 실제로 한 번 돌려 본다
export default function ServerTest() {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");

  async function run() {
    setBusy(true); setErr(""); setRes(null);
    try {
      setRes(await analyze({ registryText: SAMPLE_REGISTRY, contractText: SAMPLE_CONTRACT, ...SAMPLE_PROPERTY }));
    } catch (e) {
      setErr(e.name === "AbortError" ? "서버 응답이 늦어요. 잠시 뒤 다시 눌러 주세요." : e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="st-title">
      <span className="demo-label">예시 데이터</span>
      <h2 id="st-title" className="h2" style={{ margin: "8px 0 4px" }}>예시 서류로 분석 서버 시험</h2>
      <p className="small" style={{ margin: "0 0 14px" }}>
        가짜 등기부(집값 2억, 보증금 1억, 임대인 이영희)를 서버로 보내 실제 분석 결과를 받아 봐요.
      </p>
      <button type="button" className="btn btn-primary" onClick={run} disabled={busy}>
        {busy ? "분석하는 중…" : "예시로 분석해 보기"}
      </button>
      {err && <p className="small" role="alert" style={{ color: "var(--danger)", margin: "10px 0 0" }}>{err}</p>}
      {res && (
        <div style={{ marginTop: 14 }} aria-live="polite">
          <div className="stat-grid">
            <div className="stat"><span className="caption">유효 근저당 합계</span><span className="numeric">{won(res.summary.mortgageAmount)}</span></div>
            <div className="stat"><span className="caption">보증금 포함 비율</span><span className="numeric">{Math.round(res.summary.ratio * 100)}%</span></div>
          </div>
          <p className="small" style={{ margin: "10px 0 4px" }}>
            확인이 필요한 항목 <b>{res.findings.length}건</b> · 특약에서 빠진 것 같은 내용 <b>{res.missingClauses?.length ?? 0}건</b>
          </p>
          <ul className="small" style={{ margin: "4px 0 0", paddingLeft: 18 }}>
            {res.findings.slice(0, 3).map((f) => (
              <li key={f.code + f.where}>[{f.level}] {f.title} ({f.where})</li>
            ))}
          </ul>
          <p className="caption" style={{ margin: "10px 0 0" }}>{res.disclaimer}</p>
        </div>
      )}
    </section>
  );
}
