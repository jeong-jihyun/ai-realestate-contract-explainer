"use client";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { loadSettings } from "../lib/store";
import { checkFile, MAX_MB, MAX_PAGES } from "../lib/ocr";

const METHOD = {
  text: "글 파일에서 그대로 가져왔어요",
  "pdf-text": "PDF 안에 들어 있는 글자를 그대로 꺼냈어요",
  ocr: "그림에서 글자를 읽었어요(OCR)",
  mixed: "PDF 글자 + 그림에서 읽은 글자를 합쳤어요",
};

// PDF·사진·TXT 파일 선택 → 폰 안에서 글로 바꿔 onText로 넘긴다. 카메라는 켜지 않는다(capture 속성 없음).
export default function DocImport({ id, onText, info, onInfo, ref }) {
  const inputRef = useRef(null);
  const camRef = useRef(null);
  const [camera, setCamera] = useState(false);
  const [inApp, setInApp] = useState(false);
  useEffect(() => {
    setCamera(!!loadSettings().camera);
    // 카카오톡·네이버·인스타 등 앱 안 브라우저는 카메라·파일 창을 막는 경우가 있다
    setInApp(/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent || ""));
  }, []);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState({ label: "", pct: 0 });
  const [err, setErr] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  // 붙여넣은 이미지도 파일 선택과 같은 길로 읽는다
  useImperativeHandle(ref, () => ({ importFile: (f) => readOne(f) }));

  async function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    await readOne(f);
  }

  async function readOne(f) {
    const bad = checkFile(f);
    if (bad) { setErr(bad); return; }
    setErr(""); setBusy(true); setProg({ label: "파일 여는 중", pct: 0 });
    const started = Date.now();
    try {
      const { readFile } = await import("../lib/ocr");
      const r = await readFile(f, (p) => setProg(p));
      if (!r.text.replace(/\s/g, "")) throw new Error("글자를 찾지 못했어요. 더 선명한 파일로 다시 해 보거나 글을 붙여 넣어 주세요.");
      onText(r.text, { ...r, fileName: f.name, sec: Math.round((Date.now() - started) / 1000) });
    } catch (x) {
      setErr(x?.message || "파일을 읽지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  const low = info && info.confidence != null && info.confidence < 70;

  return (
    <div className="doc-import">
      <input ref={inputRef} id={`${id}-file`} type="file" className="sr-only"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,application/pdf,text/plain" onChange={pick} tabIndex={-1} aria-hidden="true" />
      <button type="button" className="chip-btn" onClick={() => inputRef.current?.click()} disabled={busy}>
        PDF·사진 파일 선택
      </button>
      {camera && (
        <>
          {/* 카메라 촬영: '내 정보 → 설정'에서 켠 경우에만 보이고, 누를 때만 카메라가 켜진다 */}
          <input ref={camRef} id={`${id}-cam`} type="file" className="sr-only" accept="image/*" capture="environment" onChange={pick} tabIndex={-1} aria-hidden="true" />
          <button type="button" className="chip-btn" onClick={() => camRef.current?.click()} disabled={busy}>카메라로 찍기</button>
        </>
      )}
      <span className="caption">
        PDF·JPG·PNG·TXT · {MAX_MB}MB · {MAX_PAGES}쪽까지
        {camera ? " · 찍을 때는 서류 전체가 밝고 반듯하게" : <> · 카메라로 찍으려면 <a href="/me" className="inline-link">내 정보 → 설정</a>에서 켜세요</>}
      </span>
      {camera && inApp && (
        <p className="warnline small" style={{ flex: "1 1 100%", margin: 0 }}>
          카카오톡 같은 앱 안 브라우저에서는 카메라가 열리지 않을 수 있어요. 오른쪽 위 ⋮ → '다른 브라우저로 열기'로 크롬·삼성 인터넷에서 열어 주세요.
        </p>
      )}

      {busy && (
        <div className="ocr-prog" role="status" aria-live="polite">
          <b className="small">{prog.label || "읽는 중"} {prog.pct ? `${prog.pct}%` : ""}</b>
          <div className="ss-bar"><span style={{ width: `${Math.max(4, prog.pct || 0)}%` }} /></div>
          <p className="caption" style={{ margin: "6px 0 0" }}>파일은 서버로 보내지 않고 이 폰에서만 읽어요. 사진 한 장에 10~40초쯤 걸려요.</p>
        </div>
      )}
      {err && <p className="small" role="alert" style={{ color: "var(--danger)", margin: "8px 0 0" }}>{err}</p>}

      {info && !busy && (
        <div className={`ocr-review ${low ? "low" : ""}`}>
          <p className="small" style={{ margin: 0 }}>
            <b>{info.fileName}</b> · {METHOD[info.method]} · {info.pages}쪽 · {info.sec}초
            {info.confidence != null && <> · 인식 신뢰도 <b>{info.confidence}%</b></>}
          </p>
          {info.skippedPages > 0 && <p className="caption" style={{ margin: "4px 0 0" }}>앞 {info.pages}쪽만 읽었어요. 나머지 {info.skippedPages}쪽은 따로 올려 주세요.</p>}
          {(info.method === "ocr" || info.method === "mixed") && (
            <p className="caption" style={{ margin: "4px 0 0" }}>
              {low ? "신뢰도가 낮아요. 숫자·이름이 틀렸을 수 있으니 원본과 꼭 비교해 고쳐 주세요." : "그림에서 읽은 글은 틀릴 수 있어요. 원본과 비교해 확인해 주세요."}
            </p>
          )}
          {info.preview && (
            <>
              <button type="button" className="link-btn" onClick={() => setShowPreview((v) => !v)} aria-expanded={showPreview}>
                {showPreview ? "원본 접기" : "원본 보기 (첫 쪽)"}
              </button>
              {showPreview && <img className="ocr-preview" src={info.preview} alt={`${info.fileName} 첫 쪽 원본`} />}
            </>
          )}
          <label className="check" style={{ marginTop: 8 }}>
            <input type="checkbox" checked={!!info.confirmed} onChange={(e) => onInfo({ ...info, confirmed: e.target.checked })} />
            <span>아래 글을 원본과 비교해 확인했어요 {info.method === "ocr" || info.method === "mixed" ? "(필수)" : ""}</span>
          </label>
        </div>
      )}
    </div>
  );
}
