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
export const openFromHistory = (item) => write(KEYS.last, item);
export const saveLast = (r) => { const ok = write(KEYS.last, r); addHistory(r); return ok; };
// 마지막 결과 일부만 고쳐 저장 (확인 체크, AI 동의·해설 등)
export const patchLast = (patch) => {
  const cur = read(KEYS.last);
  if (!cur) return null;
  const next = { ...cur, ...patch };
  write(KEYS.last, next);
  updateHistory(cur.at, patch);
  return next;
};

// ---- 분석 기록 (이 기기에만, 최근 20건) ----
const HKEY = "jipmunseo.history.v1";
const SKEY = "jipmunseo.settings.v1";
export const loadHistory = () => read(HKEY) || [];
function writeHistory(list) {
  // 저장 공간이 모자라면 오래된 것부터 빼고 다시 시도
  let l = list.slice(0, 20);
  while (l.length && !write(HKEY, l)) l = l.slice(0, -1);
  return l;
}
export const addHistory = (item) => writeHistory([item, ...loadHistory().filter((h) => h.at !== item.at)]);
export const removeHistory = (at) => writeHistory(loadHistory().filter((h) => h.at !== at));
export const clearHistory = () => { remove(HKEY); remove(KEYS.last); };
export const updateHistory = (at, patch) => {
  const l = loadHistory();
  const i = l.findIndex((h) => h.at === at);
  if (i >= 0) { l[i] = { ...l[i], ...patch }; writeHistory(l); }
};
export const loadSettings = () => ({ camera: false, ...(read(SKEY) || {}) });
export const saveSettings = (s) => write(SKEY, s);
