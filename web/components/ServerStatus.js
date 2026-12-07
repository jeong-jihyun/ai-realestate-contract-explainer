"use client";
import { useCallback, useEffect, useState } from "react";
import { wakeServer } from "../lib/api";

// 무료 서버가 잠들어 있으면 "깨우는 중" 진행을 보여 준다 (말로만 '진행 중'이라 하지 않게 초를 표시)
export default function ServerStatus({ compact = false }) {
  const [state, setState] = useState("checking"); // checking | waking | ready | error
  const [sec, setSec] = useState(0);

  const run = useCallback(async () => {
    setState("checking");
    setSec(0);
    const r = await wakeServer({ onTick: (s) => { setSec(s); if (s >= 3) setState("waking"); } });
    setState(r.ok ? "ready" : "error");
  }, []);

  useEffect(() => { run(); }, [run]);

  const pct = Math.min(100, Math.round((sec / 60) * 100));
  const label = {
    checking: "분석 서버 연결 확인 중…",
    waking: `분석 서버를 깨우는 중… ${sec}초`,
    ready: "분석 서버 준비 완료",
    error: "분석 서버에 연결하지 못했어요",
  }[state];

  return (
    <div className={`server-status s-${state}${compact ? " compact" : ""}`} role="status" aria-live="polite">
      <div className="ss-row">
        <span className="ss-dot" aria-hidden="true" />
        <b>{label}</b>
        {state === "error" && (
          <button type="button" className="ss-retry" onClick={run}>다시 시도</button>
        )}
      </div>
      {state === "waking" && (
        <>
          <div className="ss-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
          <p className="caption" style={{ margin: "6px 0 0" }}>
            무료 서버라 한동안 안 쓰면 잠들어요. 처음 한 번은 최대 1분쯤 걸려요.
          </p>
        </>
      )}
      {state === "error" && (
        <p className="caption" style={{ margin: "6px 0 0" }}>인터넷 연결을 확인하고 다시 시도해 주세요.</p>
      )}
    </div>
  );
}
