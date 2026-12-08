"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MoneyField from "../../components/MoneyField";
import DocImport from "../../components/DocImport";
import DocResources from "../../components/DocResources";
import ServerStatus from "../../components/ServerStatus";
import { analyze, wakeServer } from "../../lib/api";
import { mask, normalize, preview } from "../../lib/registry";
import { SAMPLE_CONTRACT, SAMPLE_PROPERTY, SAMPLE_REGISTRY } from "../../lib/sample";
import { clearDraft, loadDraft, saveDraft, saveLast } from "../../lib/store";

const EMPTY = { step: 1, registry: "", contract: "", type: "전세", price: "", deposit: "", monthly: "", landlord: "", isSample: false, regInfo: null, conInfo: null };
const STEPS = ["서류 추가", "거래 조건", "분석"];

export default function AnalyzeFlow() {
  const router = useRouter();
  const [d, setD] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [masked, setMasked] = useState(0);
  const [note, setNote] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tried, setTried] = useState(false);
  const [phase, setPhase] = useState(0); // 1 입력 확인 2 서버 연결 3 규칙 검사 4 결과 저장
  const [wakeSec, setWakeSec] = useState(0);
  const cancelRef = useRef(false);
  const regRef = useRef(null);
  const conRef = useRef(null);
  const regImp = useRef(null);
  const conImp = useRef(null);
  const topRef = useRef(null);

  // 임시 저장 불러오기
  useEffect(() => {
    const saved = loadDraft();
    if (saved) { setD({ ...EMPTY, ...saved }); setSavedAt(saved.savedAt || null); }
    setLoaded(true);
  }, []);
  // 바뀔 때마다 0.5초 뒤 이 기기에 저장
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => { if (saveDraft(d)) setSavedAt(Date.now()); }, 500);
    return () => clearTimeout(t);
  }, [d, loaded]);

  const set = (patch) => setD((p) => ({ ...p, ...patch }));
  const setText = (key, raw) => {
    const m = mask(raw);
    if (m.count) { setMasked((c) => c + m.count); setNote(`개인정보로 보이는 번호 ${m.count}건을 가렸어요.`); }
    set({ [key]: m.text, isSample: false });
  };
  const fromFile = (key, infoKey) => (text, info) => {
    const m = mask(text);
    if (m.count) setMasked((c) => c + m.count);
    set({ [key]: m.text, [infoKey]: { ...info, confirmed: false }, isSample: false });
    setNote(m.count ? `파일에서 글을 가져왔어요. 개인정보로 보이는 번호 ${m.count}건을 가렸어요.` : "파일에서 글을 가져왔어요. 원본과 비교해 확인해 주세요.");
  };
  const needConfirm = (info) => info && (info.method === "ocr" || info.method === "mixed") && !info.confirmed;
  const goStep = (n) => { set({ step: n }); setTried(false); setNote(""); topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  // 클립보드에 이미지(캡처)가 있으면 사진처럼 글자를 읽는다
  function imageFrom(items) {
    for (const it of items || []) {
      if (it.kind === "file" && it.type.startsWith("image/")) {
        const f = it.getAsFile();
        if (f) return new File([f], `붙여넣은 이미지.${(it.type.split("/")[1] || "png")}`, { type: it.type });
      }
    }
    return null;
  }
  function onPasteBox(e, imp) {
    const f = imageFrom(e.clipboardData?.items);
    if (!f) return;
    e.preventDefault();
    imp.current?.importFile(f);
  }
  async function paste(key, ref, imp) {
    try {
      if (navigator.clipboard?.read) {
        try {
          const items = await navigator.clipboard.read();
          for (const it of items) {
            const t = it.types.find((x) => x.startsWith("image/"));
            if (t) {
              const b = await it.getType(t);
              imp.current?.importFile(new File([b], `붙여넣은 이미지.${t.split("/")[1] || "png"}`, { type: t }));
              return;
            }
          }
        } catch { /* 이미지 읽기를 막는 브라우저는 글자 붙여넣기로 넘어간다 */ }
      }
      const t = await navigator.clipboard.readText();
      if (!t) throw new Error("empty");
      setText(key, t);
      setNote((n) => n || "붙여 넣었어요.");
    } catch {
      ref.current?.focus();
      setNote("이 브라우저는 버튼으로 붙여넣기를 막고 있어요. 입력칸을 길게 눌러 '붙여넣기'를 선택해 주세요. 캡처 이미지는 'PDF·사진 파일 선택'으로 올려 주세요.");
    }
  }
  function fillSample() {
    setD((p) => ({ ...p, regInfo: null, conInfo: null, registry: SAMPLE_REGISTRY, contract: SAMPLE_CONTRACT, price: SAMPLE_PROPERTY.price, deposit: SAMPLE_PROPERTY.deposit, landlord: SAMPLE_PROPERTY.landlordName, type: "전세", monthly: "", isSample: true }));
    setNote("예시(가짜) 서류를 넣었어요. 실제 거래 자료가 아닙니다.");
  }
  function reset() {
    if (!window.confirm("넣은 서류와 거래 조건을 모두 지우고 처음부터 할까요?")) return;
    clearDraft(); setD(EMPTY); setMasked(0); setNote(""); setAgree(false); setErr(""); setSavedAt(null);
  }

  const pv = preview(d.registry);
  const canNext1 = pv.found && !needConfirm(d.regInfo) && !needConfirm(d.conInfo);

  // 거래 조건 검사
  const priceErr = tried && !d.price ? "집값을 넣어 주세요." : "";
  const depErr = tried && !d.deposit ? "보증금을 넣어 주세요." : "";
  const warns = [];
  if (d.price && d.deposit && d.deposit > d.price) warns.push("보증금이 집값보다 커요. 숫자를 다시 확인해 주세요.");
  if (d.price && d.price > 1e11) warns.push("집값이 1,000억 원이 넘어요. 0이 더 붙지 않았는지 확인해 주세요.");
  if (d.price && d.price < 1e6) warns.push("집값이 100만 원보다 작아요. 원 단위로 넣었는지 확인해 주세요.");

  async function run() {
    setTried(true);
    if (!d.price || !d.deposit || !agree) return;
    setBusy(true); setErr(""); cancelRef.current = false; setPhase(1);
    try {
      setPhase(2);
      const w = await wakeServer({ onTick: setWakeSec, maxSec: 90 });
      if (!w.ok) throw new Error("분석 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");
      if (cancelRef.current) return;
      setPhase(3);
      const body = {
        registryText: normalize(d.registry),
        contractText: d.contract.trim() ? d.contract : null,
        price: Number(d.price), deposit: Number(d.deposit),
        landlordName: d.landlord.trim() || null,
      };
      const result = await analyze(body);
      if (cancelRef.current) return;
      setPhase(4);
      saveLast({ at: Date.now(), isSample: d.isSample, input: { type: d.type, price: body.price, deposit: body.deposit, monthly: d.monthly || null, landlordName: body.landlordName, registryText: body.registryText, contractText: body.contractText }, result });
      router.push("/result");
    } catch (e) {
      setErr(e.name === "AbortError" ? "서버 응답이 늦어요. 서버가 깨어난 뒤 다시 눌러 주세요." : e.message);
    } finally {
      setBusy(false); setPhase(0);
    }
  }

  if (!loaded) return <div className="card" aria-busy="true"><p className="small" style={{ margin: 0 }}>불러오는 중…</p></div>;

  return (
    <div ref={topRef} style={{ scrollMarginTop: 80 }}>
      <ol className="stepper" aria-label="진행 단계">
        {STEPS.map((s, i) => (
          <li key={s} className={i + 1 === d.step ? "on" : i + 1 < d.step ? "done" : ""} aria-current={i + 1 === d.step ? "step" : undefined}>
            <span>{i + 1}</span>{s}
          </li>
        ))}
      </ol>

      <div className="draft-line caption" aria-live="polite">
        {savedAt ? `이 기기에 임시 저장됨 · ${new Date(savedAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}` : "쓰는 내용은 이 기기에만 임시 저장돼요"}
        <button type="button" className="link-btn" onClick={reset}>처음부터</button>
      </div>

      {note && <p className="toastline small" role="status">{note}</p>}

      {d.step === 1 && (
        <>
          <div className="cols">
          <section className="card" aria-labelledby="reg-title">
            <div className="doc-head">
              <span className="file-ico" aria-hidden="true">등기</span>
              <div style={{ flex: 1 }}>
                <h2 id="reg-title" className="h2" style={{ fontSize: 16 }}>등기부등본</h2>
                <p className="caption" style={{ margin: 0 }}>갑구·을구가 들어 있는 글 전체</p>
              </div>
              <span className="badge">필수</span>
            </div>
            <div className="tool-row">
              <button type="button" className="chip-btn" onClick={() => paste("registry", regRef, regImp)}>붙여넣기</button>
              <button type="button" className="chip-btn" onClick={fillSample}>예시 넣기</button>
              {d.registry && <button type="button" className="chip-btn ghost" onClick={() => set({ registry: "", regInfo: null })}>지우기</button>}
            </div>
            <DocImport ref={regImp} id="reg" onText={fromFile("registry", "regInfo")} info={d.regInfo} onInfo={(i) => set({ regInfo: i })} />
            <label htmlFor="reg" className="sr-only">등기부등본 글</label>
            <textarea id="reg" ref={regRef} onPaste={(e) => onPasteBox(e, regImp)} className="doc-text" rows={8} value={d.registry}
              placeholder={"【갑구】 (소유권에 관한 사항)\n1 소유권이전 … 소유자 홍길동\n【을구】 (소유권 이외의 권리에 관한 사항)\n1 근저당권설정 … 채권최고액 금 …원"}
              onChange={(e) => setText("registry", e.target.value)} />
            {d.registry && (
              <div className={`preview ${pv.found ? "ok" : "bad"}`} aria-live="polite">
                {pv.found ? (
                  <>
                    <b>{pv.hasGap ? "갑구" : ""}{pv.hasGap && pv.hasEul ? "·" : ""}{pv.hasEul ? "을구" : ""}를 찾았어요</b>
                    <span className="caption"> 갑구 {pv.gap.length}개 · 을구 {pv.eul.length}개 항목{pv.cancelled ? ` · 말소 관련 ${pv.cancelled}개는 합계에서 빠져요` : ""}</span>
                    <details>
                      <summary>읽은 항목 보기</summary>
                      {[["갑구", pv.gap], ["을구", pv.eul]].map(([k, list]) => list.length > 0 && (
                        <div key={k}>
                          <p className="caption" style={{ margin: "8px 0 2px", fontWeight: 700 }}>{k}</p>
                          <ul className="entry-list">
                            {list.map((e) => (
                              <li key={k + e.no} className={e.cancelled ? "cancelled" : ""}>
                                <span className="no">{e.no}</span><span className="tx">{e.text}</span>
                                {e.cancelled && <span className="tag">말소</span>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </details>
                  </>
                ) : (
                  <b>갑구·을구를 찾지 못했어요. 【갑구】【을구】 글자가 들어 있는지 확인해 주세요.</b>
                )}
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="con-title">
            <div className="doc-head">
              <span className="file-ico" aria-hidden="true">계약</span>
              <div style={{ flex: 1 }}>
                <h2 id="con-title" className="h2" style={{ fontSize: 16 }}>계약서 특약</h2>
                <p className="caption" style={{ margin: 0 }}>특약사항 부분만 넣어도 돼요</p>
              </div>
              <span className="badge badge-medium">권장</span>
            </div>
            <div className="tool-row">
              <button type="button" className="chip-btn" onClick={() => paste("contract", conRef, conImp)}>붙여넣기</button>
              {d.contract && <button type="button" className="chip-btn ghost" onClick={() => set({ contract: "", conInfo: null })}>지우기</button>}
            </div>
            <DocImport ref={conImp} id="con" onText={fromFile("contract", "conInfo")} info={d.conInfo} onInfo={(i) => set({ conInfo: i })} />
            <label htmlFor="con" className="sr-only">계약서 특약 글</label>
            <textarea id="con" ref={conRef} onPaste={(e) => onPasteBox(e, conImp)} className="doc-text" rows={5} value={d.contract}
              placeholder="예) 1. 임대인은 잔금일까지 현 상태의 권리를 유지한다."
              onChange={(e) => setText("contract", e.target.value)} />
          </section>
          </div>

          <div className="cols">
          <div className="disclaimer" role="note">
            <b>서류는 이 폰에서만 읽어요</b>
            PDF·사진 파일은 서버로 보내지 않고 이 폰에서 글자로 바꿔요. 주민등록번호·휴대폰 번호는 분석 서버로 보내기 전에 자동으로 가려요{masked ? ` (지금까지 ${masked}건)` : ""}. 카메라 촬영은 '내 정보 → 설정'에서 켠 경우에만 보여요.
          </div>
          <DocResources />
          </div>

          <div className="sticky-cta">
            <button type="button" className="btn btn-primary" disabled={!canNext1} onClick={() => goStep(2)}>
              다음 · 거래 조건 입력
            </button>
            {!canNext1 && <p className="caption" style={{ margin: "6px 0 0", textAlign: "center" }}>{!pv.found ? "등기부등본 글을 넣으면 다음으로 갈 수 있어요" : "파일에서 읽은 글을 원본과 비교해 확인란에 체크해 주세요"}</p>}
          </div>
        </>
      )}

      {d.step === 2 && (
        <>
          <div className="cols">
          <section className="card" aria-labelledby="deal-title">
            <h2 id="deal-title" className="h2" style={{ fontSize: 16, marginBottom: 4 }}>거래 조건</h2>
            <p className="caption" style={{ margin: 0 }}>넣은 숫자로만 계산해요. 시세를 조회하지 않아요.</p>

            <fieldset className="field seg">
              <legend>거래 유형</legend>
              {["전세", "월세"].map((t) => (
                <label key={t} className={d.type === t ? "on" : ""}>
                  <input type="radio" name="type" value={t} checked={d.type === t} onChange={() => set({ type: t })} />{t}
                </label>
              ))}
            </fieldset>

            <MoneyField id="price" label="집값 (매매가 또는 시세)" value={d.price} onChange={(v) => set({ price: v })}
              help="비율 계산의 기준이에요. 실제 시세와 다르면 결과도 달라져요." error={priceErr} />
            <MoneyField id="deposit" label="내 보증금" value={d.deposit} onChange={(v) => set({ deposit: v })}
              help="계약서에 적힌 보증금" error={depErr} />
            {d.type === "월세" && (
              <MoneyField id="monthly" label="월세" value={d.monthly} onChange={(v) => set({ monthly: v })} optional help="기록용이에요. 비율 계산에는 쓰지 않아요." />
            )}
            <div className="field">
              <label htmlFor="landlord">계약서의 임대인 이름 <span className="caption">(권장)</span></label>
              <input id="landlord" autoComplete="off" maxLength={60} value={d.landlord} placeholder="예) 홍길동"
                onChange={(e) => set({ landlord: e.target.value })} />
              <small>등기부의 소유자와 같은지 비교해요. 띄어쓰기는 무시해요. 공동소유·법인·대리 계약은 직접 확인이 필요해요.</small>
            </div>
            {!d.landlord.trim() && <p className="warnline small">임대인 이름을 비워 두면 등기부 소유자와 같은 사람인지 비교하지 못해요. 결과에 '소유자 비교 안 함'으로 표시돼요.</p>}
            {warns.map((w) => <p key={w} className="warnline small" role="alert">{w}</p>)}
          </section>

          <div>
          <section className="card doc-summary" aria-labelledby="ds-title">
            <div className="section-head" style={{ margin: 0 }}>
              <h2 id="ds-title" className="h2" style={{ fontSize: 16 }}>넣은 서류</h2>
              <button type="button" className="link-btn" onClick={() => goStep(1)}>고치기</button>
            </div>
            <ul className="ds-list">
              <li><span className="badge">등기부</span>{d.regInfo?.fileName || (d.isSample ? "예시 글" : "붙여 넣은 글")} · 갑구 {pv.gap?.length ?? 0}개 · 을구 {pv.eul?.length ?? 0}개{pv.cancelled ? ` · 말소 관련 ${pv.cancelled}개` : ""}</li>
              <li><span className={`badge ${d.contract.trim() ? "" : "badge-high"}`}>특약</span>{d.contract.trim() ? (d.conInfo?.fileName || "넣음") : "넣지 않음 — 특약 점검을 건너뛰어요"}</li>
            </ul>
          </section>
          <section className="card">
            <label className="check">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>분석 결과는 참고용이며 <b>법률·부동산 전문가의 자문이 아님</b>을 확인했어요.</span>
            </label>
            {tried && !agree && <p className="small" role="alert" style={{ color: "var(--danger)", margin: "6px 0 0" }}>확인란에 체크해 주세요.</p>}
          </section>

          {busy ? (
            <section className="card progress-card" role="status" aria-live="polite">
              <h2 className="h2" style={{ fontSize: 16 }}>분석하는 중</h2>
              <ol className="phase-list">
                {["입력 내용 확인", wakeSec > 2 && phase === 2 ? `분석 서버 깨우는 중 (${wakeSec}초)` : "분석 서버 연결", "갑구·을구 나누기 · 규칙 검사", "결과 정리·이 기기에 저장"].map((t, i) => (
                  <li key={i} className={phase > i + 1 ? "done" : phase === i + 1 ? "on" : ""}>
                    <span aria-hidden="true">{phase > i + 1 ? "✓" : i + 1}</span>{t}
                  </li>
                ))}
              </ol>
              <button type="button" className="link-btn" onClick={() => { cancelRef.current = true; setBusy(false); setPhase(0); }}>취소</button>
            </section>
          ) : <ServerStatus compact />}
          {err && <p className="small" role="alert" style={{ color: "var(--danger)" }}>{err}</p>}
          </div>
          </div>

          <div className="sticky-cta two">
            <button type="button" className="btn btn-secondary" onClick={() => goStep(1)}>이전</button>
            <button type="button" className="btn btn-primary" onClick={run} disabled={busy}>
              {busy ? "분석하는 중…" : "분석하기"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
