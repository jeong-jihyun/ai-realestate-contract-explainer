// 글자 읽기(OCR)·PDF 파일을 우리 사이트(public/ocr)에서 직접 내려주도록 복사한다.
// 외부 CDN을 쓰지 않으므로 회사망에서 CDN이 막혀도 동작하고, 파일은 폰 밖으로 나가지 않는다.
import { cpSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = (pkg) => dirname(require.resolve(`${pkg}/package.json`));
const out = new URL("../public/ocr/", import.meta.url).pathname;

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "tesseract/core"), { recursive: true });
mkdirSync(join(out, "tesseract/lang"), { recursive: true });
mkdirSync(join(out, "pdfjs"), { recursive: true });

cpSync(join(root("tesseract.js"), "dist/worker.min.js"), join(out, "tesseract/worker.min.js"));
const core = root("tesseract.js-core");
for (const f of readdirSync(core).filter((f) => f.endsWith(".wasm.js"))) cpSync(join(core, f), join(out, "tesseract/core", f));
cpSync(join(root("@tesseract.js-data/kor"), "4.0.0_best_int/kor.traineddata.gz"), join(out, "tesseract/lang/kor.traineddata.gz"));
const pdf = root("pdfjs-dist");
cpSync(join(pdf, "build/pdf.worker.min.mjs"), join(out, "pdfjs/pdf.worker.min.mjs"));
cpSync(join(pdf, "cmaps"), join(out, "pdfjs/cmaps"), { recursive: true });
console.log("OCR assets copied to public/ocr");
