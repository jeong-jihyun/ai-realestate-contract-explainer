// 분석 서버 연결 (Render 무료: 15분 쉬면 잠들고, 깨는 데 최대 1분 정도 걸림)
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "https://jipmunseo-api-us.onrender.com").replace(/\/$/, "");

async function withTimeout(url, opts = {}, ms = 15000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctl.signal });
  } finally {
    clearTimeout(t);
  }
}

// 서버가 응답할 때까지 몇 번 두드려 깨운다. onTick(경과초)로 진행 상황을 알린다.
export async function wakeServer({ onTick, maxSec = 90 } = {}) {
  const start = Date.now();
  const timer = setInterval(() => onTick?.(Math.round((Date.now() - start) / 1000)), 1000);
  try {
    while ((Date.now() - start) / 1000 < maxSec) {
      try {
        const r = await withTimeout(`${API_URL}/health`, { cache: "no-store" }, 20000);
        if (r.ok) return { ok: true, sec: Math.round((Date.now() - start) / 1000) };
      } catch {
        /* 아직 자는 중 */
      }
      await new Promise((res) => setTimeout(res, 3000));
    }
    return { ok: false };
  } finally {
    clearInterval(timer);
  }
}

export async function analyze(body) {
  const r = await withTimeout(`${API_URL}/api/v1/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, 70000);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j?.detail?.message || j?.message || "분석 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.";
    throw new Error(msg);
  }
  return j;
}

async function post(path, body, ms = 90000) {
  const r = await withTimeout(`${API_URL}${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }, ms);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.detail?.message || j?.message || "AI 요청 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.");
  return j;
}
export async function aiStatus() {
  try {
    const r = await withTimeout(`${API_URL}/api/v1/ai/status`, { cache: "no-store" }, 20000);
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
export const aiExplain = (body) => post("/api/v1/ai/explain", body);
export const aiChat = (body) => post("/api/v1/ai/chat", body, 60000);
