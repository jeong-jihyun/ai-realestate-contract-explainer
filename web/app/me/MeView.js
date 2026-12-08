"use client";
import { useEffect, useState } from "react";
import HistoryList from "../../components/HistoryList";
import { clearDraft, clearHistory, loadHistory, loadSettings, saveSettings } from "../../lib/store";

export default function MeView() {
  const [count, setCount] = useState(0);
  const [settings, setSettings] = useState({ camera: false });
  const [key, setKey] = useState(0);
  const [msg, setMsg] = useState("");
  useEffect(() => { setCount(loadHistory().length); setSettings(loadSettings()); }, []);

  const toggle = (k) => { const s = { ...settings, [k]: !settings[k] }; setSettings(s); saveSettings(s); };
  function wipe() {
    if (!window.confirm("이 기기에 저장된 분석 기록·쓰던 글을 모두 지울까요? 되돌릴 수 없어요.")) return;
    clearHistory(); clearDraft(); setCount(0); setKey((k) => k + 1); setMsg("모두 지웠어요.");
  }

  return (
    <div className="cols">
      <div>
        <div className="section-head"><h2 className="h2">분석 기록 {count}건</h2></div>
        <HistoryList key={key} editable onChange={(l) => setCount(l.length)} />
      </div>
      <div>
        <section className="card" aria-labelledby="set-title" style={{ marginTop: 12 }}>
          <h2 id="set-title" className="h2" style={{ fontSize: 16 }}>설정</h2>
          <label className="check" style={{ marginTop: 10 }}>
            <input type="checkbox" checked={settings.camera} onChange={() => toggle("camera")} />
            <span><b>카메라로 찍기 버튼 보이기</b><br /><span className="caption">처음에는 꺼져 있어요. 켜면 서류 넣기 화면에 '카메라로 찍기' 버튼이 생겨요. 회사 등 카메라 사용이 금지된 곳에서는 켜지 마세요.</span></span>
          </label>
        </section>
        <section className="card" aria-labelledby="pv-title">
          <h2 id="pv-title" className="h2" style={{ fontSize: 16 }}>내 정보는 어디에 있나요?</h2>
          <ul className="small" style={{ margin: "8px 0 0", paddingLeft: 18 }}>
            <li>분석 기록·쓰던 글은 <b>이 기기 브라우저에만</b> 저장돼요. 로그인·서버 저장이 없어요.</li>
            <li>PDF·사진은 이 폰에서 글자로 바꾸고 서버로 보내지 않아요.</li>
            <li>분석할 때는 주민번호·휴대폰 번호를 가린 글만 분석 서버로 보내고, 서버는 저장하지 않아요.</li>
            <li>AI 해설은 동의한 분석 건만 Google Gemini(무료 등급)로 보내요. 무료 등급 내용은 Google이 서비스 개선에 쓸 수 있어요.</li>
            <li>브라우저 기록을 지우거나 다른 기기에서는 기록이 보이지 않아요.</li>
          </ul>
          <button type="button" className="btn btn-secondary" style={{ marginTop: 14, color: "var(--danger)" }} onClick={wipe}>이 기기의 기록 모두 지우기</button>
          {msg && <p className="small" role="status" style={{ margin: "8px 0 0" }}>{msg}</p>}
        </section>
        <p className="caption build-tag">화면 버전 {process.env.NEXT_PUBLIC_BUILD || "dev"} · 법률 자문이 아닌 참고용 도구예요.</p>
      </div>
    </div>
  );
}
