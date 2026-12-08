// 이 기기(브라우저)에만 저장. 서버에는 저장하지 않는다. 저장이 막힌 브라우저에서도 화면이 멈추지 않게 try/catch.
const KEYS = { draft: "jipmunseo.draft.v1", last: "jipmunseo.lastResult.v1" };

function read(key) {
  try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
function remove(key) {
  try { localStorage.removeItem(key); } catch { /* 무시 */ }
}

export const loadDraft = () => read(KEYS.draft);
const noPreview = (i) => (i ? { ...i, preview: null } : i); // 원본 그림은 저장하지 않음(용량·개인정보)
export const saveDraft = (d) => write(KEYS.draft, { ...d, regInfo: noPreview(d.regInfo), conInfo: noPreview(d.conInfo), savedAt: Date.now() });
export const clearDraft = () => remove(KEYS.draft);
export const loadLast = () => read(KEYS.last);
export const saveLast = (r) => write(KEYS.last, r);
// 마지막 결과 일부만 고쳐 저장 (확인 체크, AI 동의·해설 등)
export const patchLast = (patch) => {
  const cur = read(KEYS.last);
  if (!cur) return null;
  const next = { ...cur, ...patch };
  write(KEYS.last, next);
  return next;
};
