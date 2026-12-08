"use client";
import { useEffect, useRef, useState } from "react";
import { aiChat, aiExplain, aiStatus } from "../../lib/api";
import { patchLast } from "../../lib/store";

const ROLES = ["임차인(세입자)", "임대인(집주인)"];
const SUGGEST = ["가압류가 있으면 보증금은 어떻게 되나요?", "근저당이 잔금 때 말소됐는지 어떻게 확인해요?", "전세보증보험 가입에 문제 될 만한 게 있나요?"];

function Elapsed({ on }) {
  const [s, setS] = useState(0);
  useEffect(() => { if (!on) return; setS(0); const t = setInterval(() => setS((x) => x + 1), 1000); return () => clearInterval(t); }, [on]);
  return on ? <span>{s}초</span> : null;
}

async function copy(text, setMsg) {
  try { await navigator.clipboard.writeText(text); setMsg("복사했어요."); } catch { setMsg("복사가 막혀 있어요. 글을 길게 눌러 복사해 주세요."); }
  setTimeout(() => setMsg(""), 2500);
}

// AI 쉬운 해설: 분석 건마다 동의를 받고, 가린 글만 보낸다
export default function AiPanel({ last, onChange }) {
  const [status, setStatus] = useState(null);
  const [role, setRole] = useState(last.aiRole || ROLES[0]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const endRef = useRef(null);
  const ai = last.ai;
  const chat = last.aiChat || [];
  const consented = !!last.aiConsent;

  useEffect(() => { aiStatus().then(setStatus); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [chat.length]);

  const payload = () => ({
    consent: true,
    analysis: { summary: last.result.summary, findings: last.result.findings, missingClauses: last.result.missingClauses },
    registryText: last.input.registryText, contractText: last.input.contractText, role,
  });

  async function start() {
    setBusy(true); setErr("");
    try {
      const out = await aiExplain(payload());
      onChange(patchLast({ aiConsent: true, aiRole: role, ai: out }));
      setStatus((s) => s && { ...s, remainingToday: out.remainingToday });
    } catch (e) {
      setErr(e.name === "AbortError" ? "AI 응답이 늦어요. 잠시 뒤 다시 눌러 주세요." : e.message);
    } finally { setBusy(false); }
  }

  async function ask(text) {
    const question = (text || q).trim();
    if (!question || chatBusy) return;
    setQ(""); setChatBusy(true); setErr("");
    const next = [...chat, { role: "user", text: question }];
    onChange(patchLast({ aiChat: next }));
    try {
      const r = await aiChat({ ...payload(), question, history: chat });
      onChange(patchLast({ aiChat: [...next, { role: "model", text: r.answer }] }));
      setStatus((s) => s && { ...s, remainingToday: r.remainingToday });
    } catch (e) {
      onChange(patchLast({ aiChat: chat }));
      setQ(question);
      setErr(e.name === "AbortError" ? "AI 응답이 늦어요. 다시 보내 주세요." : e.message);
    } finally { setChatBusy(false); }
  }

  if (status && !status.configured) {
    return <section className="card span2"><b>AI 해설 준비 중</b><p className="small" style={{ margin: "6px 0 0" }}>서버에 AI 키를 넣는 중이에요. 규칙 분석 결과는 그대로 볼 수 있어요.</p></section>;
  }

  if (!consented && !ai) {
    return (
      <section className="card ai-consent span2" aria-labelledby="ai-c-title">
        <h2 id="ai-c-title" className="h2" style={{ fontSize: 16 }}>AI 쉬운 해설 (선택)</h2>
        <p className="small" style={{ margin: "6px 0 10px" }}>항목별 쉬운 풀이, 계약 전에 물어볼 질문, 특약 예시 문장을 만들어 드려요. 그 뒤에 자유롭게 질문할 수도 있어요.</p>
        <fieldset className="field seg" style={{ marginTop: 0 }}>
          <legend>내 입장</legend>
          {ROLES.map((x) => (
            <label key={x} className={role === x ? "on" : ""}><input type="radio" name="role" checked={role === x} onChange={() => setRole(x)} />{x}</label>
          ))}
        </fieldset>
        <div className="consent-box">
          <b>보내는 내용 (이번 분석 1건)</b>
          <ul>
            <li>등기부·특약 글 — 주민번호·휴대폰은 이미 가린 상태</li>
            <li>규칙 분석 결과와 넣은 금액</li>
          </ul>
          <b>받는 곳</b>
          <ul>
            <li>Google Gemini(무료 등급). 무료 등급에 보낸 내용은 Google이 서비스 개선에 쓸 수 있어요.</li>
            <li>우리 서버는 보낸 글을 저장하지 않아요.</li>
          </ul>
          <p className="caption" style={{ margin: 0 }}>AI 설명은 틀릴 수 있고 법률 자문이 아니에요. 한 사람 하루 {status?.perDay ?? 20}번까지.</p>
        </div>
        <label className="check" style={{ marginTop: 12 }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>위 내용을 이해했고, 이번 분석 건을 AI로 보내는 데 동의해요.</span>
        </label>
        {err && <p className="small" role="alert" style={{ color: "var(--danger)" }}>{err}</p>}
        <button type="button" className="btn btn-primary" style={{ marginTop: 12 }} disabled={!agree || busy} onClick={start}>
          {busy ? <>AI가 읽는 중… <Elapsed on={busy} /></> : "동의하고 AI 해설 받기"}
        </button>
        {busy && <p className="caption" role="status" style={{ margin: "6px 0 0" }}>보통 10~30초 걸려요. 서버가 자고 있었다면 더 걸릴 수 있어요.</p>}
      </section>
    );
  }

  return (
    <>
      {msg && <p className="toastline small span2" role="status">{msg}</p>}
      {!ai && consented && (
        <section className="card">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={start}>{busy ? <>AI가 읽는 중… <Elapsed on={busy} /></> : "AI 해설 다시 받기"}</button>
        </section>
      )}
      {ai && (
        <>
          <section className="card ai-card span2">
            <span className="badge badge-medium">AI 참고 설명 · {role}</span>
            <p className="body" style={{ margin: "10px 0 0" }}>{ai.overview}</p>
            <p className="caption" style={{ margin: "8px 0 0" }}>{ai.notice}</p>
          </section>
          {ai.items?.length > 0 && (
            <section className="card">
              <h2 className="h2" style={{ fontSize: 16 }}>항목별 쉬운 풀이</h2>
              {ai.items.map((it, i) => (
                <div key={i} className="ai-item">
                  <b>{it.title}</b> <span className="caption">{it.where}</span>
                  <p className="small" style={{ margin: "4px 0 0", color: "var(--ink-900)" }}>{it.plain}</p>
                  <p className="small" style={{ margin: "4px 0 0" }}><b>생길 수 있는 일</b> {it.mayHappen}</p>
                </div>
              ))}
            </section>
          )}
          {ai.questions?.length > 0 && (
            <section className="card">
              <div className="section-head" style={{ margin: 0 }}><h2 className="h2" style={{ fontSize: 16 }}>계약 전에 물어볼 질문</h2>
                <button type="button" className="link-btn" onClick={() => copy(ai.questions.map((x, i) => `${i + 1}. [${x.to}] ${x.question}`).join("\n"), setMsg)}>모두 복사</button></div>
              <ol className="q-list">
                {ai.questions.map((x, i) => <li key={i}><span className="badge">{x.to}</span> {x.question}<span className="caption">{x.why}</span></li>)}
              </ol>
            </section>
          )}
          {ai.clauses?.length > 0 && (
            <section className="card">
              <h2 className="h2" style={{ fontSize: 16 }}>특약 예시 문장</h2>
              {ai.clauses.map((c, i) => (
                <div key={i} className="ai-item">
                  <b>{c.topic}</b>
                  <p className="clause-ex">{c.example}</p>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <span className="caption">{c.note}</span>
                    <button type="button" className="chip-btn ghost" onClick={() => copy(c.example, setMsg)}>복사</button>
                  </div>
                </div>
              ))}
            </section>
          )}
        </>
      )}

      <section className="card" aria-labelledby="chat-title">
        <h2 id="chat-title" className="h2" style={{ fontSize: 16 }}>결과에 대해 물어보기</h2>
        <div className="chat" aria-live="polite">
          {chat.length === 0 && <div className="tool-row" style={{ margin: "8px 0" }}>{SUGGEST.map((s) => <button key={s} type="button" className="chip-btn ghost" onClick={() => ask(s)}>{s}</button>)}</div>}
          {chat.map((m, i) => <p key={i} className={`bubble ${m.role}`}>{m.text}</p>)}
          {chatBusy && <p className="bubble model" role="status">생각하는 중… <Elapsed on={chatBusy} /></p>}
          <div ref={endRef} />
        </div>
        {err && <p className="small" role="alert" style={{ color: "var(--danger)" }}>{err}</p>}
        <form className="chat-form" onSubmit={(e) => { e.preventDefault(); ask(); }}>
          <label htmlFor="ai-q" className="sr-only">질문</label>
          <input id="ai-q" value={q} maxLength={1000} placeholder="예) 신탁이 뭐예요?" onChange={(e) => setQ(e.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={!q.trim() || chatBusy}>보내기</button>
        </form>
        <p className="caption" style={{ margin: "6px 0 0" }}>오늘 남은 AI 사용 {status?.remainingToday ?? "-"}번 · 이번 분석 건에 동의한 내용으로만 답해요.</p>
      </section>
    </>
  );
}
