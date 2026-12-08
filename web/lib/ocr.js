// PDF·사진 → 글. 모든 처리는 이 폰(브라우저) 안에서 하고 파일을 서버로 보내지 않는다.
// 카메라는 켜지 않는다(사내 보안). 파일 선택만 받는다.
// 엔진·언어 파일은 우리 사이트 /ocr/ 에서 내려받는다(외부 CDN 미사용, 처음 한 번 받으면 브라우저에 보관).

export const MAX_MB = 20;
export const MAX_PAGES = 10;
const TEXT_MIN_PER_PAGE = 40; // PDF 안 글자가 이보다 적으면 그림으로 된 PDF로 보고 OCR

const isPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
const isText = (f) => f.type.startsWith("text/") || /\.txt$/i.test(f.name);
const isImage = (f) => /^image\/(png|jpe?g|webp|bmp|gif)$/i.test(f.type) || /\.(png|jpe?g|webp|bmp|gif)$/i.test(f.name);
const isHeic = (f) => /heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name);

export function checkFile(f) {
  if (!f) return "파일을 고르지 않았어요.";
  if (f.size > MAX_MB * 1024 * 1024) return `파일이 ${MAX_MB}MB보다 커요. 필요한 쪽만 따로 저장해서 올려 주세요.`;
  if (isHeic(f)) return "HEIC 사진은 이 브라우저에서 읽지 못할 수 있어요. 사진 앱에서 JPG로 내보내거나 화면 캡처(PNG)로 올려 주세요.";
  if (!isPdf(f) && !isText(f) && !isImage(f)) return "PDF, JPG, PNG, TXT 파일만 읽을 수 있어요.";
  return "";
}

let workerPromise = null;
async function getWorker(onProgress) {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import("tesseract.js");
      return createWorker("kor", 1, {
        workerPath: "/ocr/tesseract/worker.min.js",
        corePath: "/ocr/tesseract/core",
        langPath: "/ocr/tesseract/lang",
        logger: (m) => onProgressRef.fn?.(m),
      });
    })().catch((e) => { workerPromise = null; throw e; });
  }
  onProgressRef.fn = onProgress;
  return workerPromise;
}
const onProgressRef = { fn: null };

// 사진 크기 맞추기: 큰 사진은 폰 메모리를 위해 긴 변 2400px로 줄이고,
// 작은 캡처(인터넷 예시 그림 등)는 글자가 작아 못 읽으므로 긴 변 2000px까지 키운다.
async function toCanvasImage(blob) {
  const bmp = await createImageBitmap(blob);
  const long = Math.max(bmp.width, bmp.height);
  const scale = long > 2400 ? 2400 / long : long < 2000 ? Math.min(3, 2000 / long) : 1;
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return c;
}

// 글자 읽기 전에 정리한 사본을 만든다(원본 미리보기는 그대로 둔다).
// - 빨간·파란 펜 표시, 연한 바탕색·도장 무늬(워터마크)는 흰색으로 지운다
// - 남은 진한 글자는 검정으로 만들어 또렷하게
export function cleanForOcr(src) {
  const c = document.createElement("canvas");
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const colorful = max - min > 70; // 빨강·파랑 같은 색 표시
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const v = colorful || lum > 150 ? 255 : 0;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

async function ocrCanvas(canvas, label, onProgress) {
  const worker = await getWorker((m) => {
    if (m.status === "recognizing text") onProgress?.({ label, pct: Math.round(m.progress * 100) });
    else onProgress?.({ label: m.status?.includes("load") || m.status?.includes("initializ") ? "글자 읽기 엔진 준비 중 (처음 한 번만 약 5MB)" : label, pct: Math.round((m.progress || 0) * 100) });
  });
  const { data } = await worker.recognize(canvas);
  return { text: data.text || "", confidence: Math.round(data.confidence || 0) };
}

// PDF 글자 레이어에서 줄 단위로 글 꺼내기.
// 1) 같은 높이(y)의 글자를 왼쪽→오른쪽으로 이어 한 줄(행)로 만든다.
// 2) 등기부 표처럼 칸이 좁아 글자가 줄바꿈된 경우("소유 / 권이 / 전"), 순위번호로 시작한 행 아래의
//    이어지는 줄 조각을 같은 칸(x 위치)에 붙여 "소유권이전"처럼 한 칸으로 되돌린다.
export function rowsToText(items) {
  if (!items.length) return "";
  const rows = [];
  for (const it of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.find((r) => Math.abs(r.y - it.y) <= Math.max(2, it.h * 0.45));
    if (row) row.items.push(it); else rows.push({ y: it.y, items: [it] });
  }
  rows.sort((a, b) => b.y - a.y);
  rows.forEach((r) => r.items.sort((a, b) => a.x - b.x));
  const out = [];
  let group = null; // 순위번호로 시작한 행 { cells:[{x,s,end}], x0 }
  const pageRight = Math.max(...items.map((i) => i.x + (i.w || 0)));
  // 표의 칸 시작 위치들(순위번호로 시작한 모든 행의 글자 x) — 빈 칸이 있는 행에서도 칸 경계를 알 수 있게
  const isEntryRow = (r) => /^\d+(-\d+)?$/.test(r.items[0].s.trim()) && r.items.length > 1;
  const colStarts = [...new Set(rows.filter(isEntryRow).flatMap((r) => r.items.map((i) => Math.round(i.x))))].sort((a, b) => a - b);
  const hangulEdge = (a, b) => /[가-힣0-9]$/.test(a) && /^[가-힣0-9]/.test(b);
  for (const r of rows) {
    const first = r.items[0];
    const isEntry = isEntryRow(r);
    if (isEntry) {
      group = { x0: first.x, cells: r.items.map((i) => ({ x: i.x, s: i.s.trim(), end: i.x + (i.w || 0), h: i.h })) };
      out.push(group);
      continue;
    }
    const startsInFirstCol = group && first.x <= group.x0 + 8;
    const isHeader = /^[【\[]|^순위|^--|^※/.test(first.s.trim());
    if (group && !startsInFirstCol && !isHeader) {
      for (const it of r.items) {
        // 이 조각보다 왼쪽에서 시작하는 칸 중 가장 가까운 칸에 붙인다
        const cand = group.cells.filter((c) => c.x <= it.x + 6);
        const cell = cand.length ? cand[cand.length - 1] : group.cells[group.cells.length - 1];
        const t = it.s.trim();
        // 앞 조각이 칸 오른쪽 끝까지 찼으면(강제 줄바꿈) 붙여 쓰고, 아니면 띄어 쓴다
        const right = colStarts.find((x) => x > cell.x + 6) ?? pageRight;
        const full = !cell.end || right - cell.end < (cell.h || 10) * 1.6;
        cell.s = cell.s ? (full && hangulEdge(cell.s, t) ? cell.s + t : `${cell.s} ${t}`) : t;
        cell.end = it.x + (it.w || 0);
      }
      continue;
    }
    group = null;
    out.push({ text: r.items.map((i) => i.s.trim()).join(" ") });
  }
  return out.map((o) => (o.cells ? o.cells.map((c) => c.s).filter(Boolean).join(" ") : o.text))
    .join("\n").replace(/[ \t]{2,}/g, " ").trim();
}

async function pdfText(page) {
  const tc = await page.getTextContent();
  const items = tc.items.filter((it) => "str" in it && it.str.trim())
    .map((it) => ({ s: it.str, x: it.transform[4], y: it.transform[5], w: it.width || 0, h: Math.abs(it.transform[3]) || 10 }));
  return rowsToText(items);
}

/**
 * 파일을 읽어 글로 바꾼다.
 * @returns {Promise<{text:string, method:'text'|'pdf-text'|'ocr'|'mixed', confidence:number|null, pages:number, skippedPages:number, preview:string|null}>}
 */
export async function readFile(file, onProgress) {
  const err = checkFile(file);
  if (err) throw new Error(err);

  if (isText(file)) {
    return { text: await file.text(), method: "text", confidence: null, pages: 1, skippedPages: 0, preview: null };
  }

  if (isImage(file)) {
    onProgress?.({ label: "사진 준비 중", pct: 0 });
    const canvas = await toCanvasImage(file);
    const preview = canvas.toDataURL("image/jpeg", 0.6);
    let r = await ocrCanvas(cleanForOcr(canvas), "사진에서 글자 읽는 중", onProgress);
    if (r.confidence < 55) {
      // 정리한 사본이 잘 안 읽히면 원본으로 한 번 더 읽어 더 나은 쪽을 쓴다
      const raw = await ocrCanvas(canvas, "다른 방법으로 다시 읽는 중", onProgress);
      if (raw.confidence > r.confidence) r = raw;
    }
    return { text: r.text, method: "ocr", confidence: r.confidence, pages: 1, skippedPages: 0, preview };
  }

  // PDF
  onProgress?.({ label: "PDF 여는 중", pct: 0 });
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/ocr/pdfjs/pdf.worker.min.mjs";
  let doc;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), cMapUrl: "/ocr/pdfjs/cmaps/", cMapPacked: true });
  try {
    doc = await task.promise;
  } catch (e) {
    if (e?.name === "PasswordException") throw new Error("암호가 걸린 PDF예요. 암호를 푼 PDF나 화면 캡처로 올려 주세요.");
    throw new Error("PDF를 열지 못했어요. 파일이 손상됐을 수 있어요.");
  }
  try {
    return await readPdf(doc, onProgress);
  } finally {
    try { await task.destroy?.(); } catch { /* 무시 */ }
  }
}

async function readPdf(doc, onProgress) {
  const total = doc.numPages;
  const n = Math.min(total, MAX_PAGES);
  const texts = [];
  const confs = [];
  let usedOcr = false, usedText = false, preview = null;
  for (let i = 1; i <= n; i++) {
    const page = await doc.getPage(i);
    onProgress?.({ label: `PDF ${i}/${n}쪽 글자 꺼내는 중`, pct: Math.round(((i - 1) / n) * 100) });
    const t = await pdfText(page);
    const viewport = page.getViewport({ scale: 2 });
    const needOcr = t.replace(/\s/g, "").length < TEXT_MIN_PER_PAGE;
    if (needOcr || i === 1) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      await page.render({ canvasContext: canvas.getContext("2d"), viewport, canvas }).promise;
      if (i === 1) preview = canvas.toDataURL("image/jpeg", 0.5);
      if (needOcr) {
        const r = await ocrCanvas(canvas, `PDF ${i}/${n}쪽 그림에서 글자 읽는 중`, onProgress);
        texts.push(r.text); confs.push(r.confidence); usedOcr = true;
        continue;
      }
    }
    texts.push(t); usedText = true;
  }
  return {
    text: texts.join("\n\n"),
    method: usedOcr && usedText ? "mixed" : usedOcr ? "ocr" : "pdf-text",
    confidence: confs.length ? Math.round(confs.reduce((a, b) => a + b, 0) / confs.length) : null,
    pages: n,
    skippedPages: total - n,
    preview,
  };
}
