// 폰 안에서 하는 가벼운 처리: 표기 맞추기, 개인정보 가리기, 갑구·을구 미리 보기.
// 실제 분석(위험 규칙·합계·비율)은 서버의 realestate 패키지가 한다. 미리 보기 규칙은 서버 registry.py와 같게 맞춘다.

// 【 갑 구 】, [갑구], ［을구］ 같은 표기를 서버가 읽는 【갑구】/【을구】로 맞춘다
export function normalize(text) {
  return (text || "")
    .replace(/\r\n?/g, "\n")
    // 표 테두리가 글자로 읽힌 것(| │ ┃, 홀로 선 ㅣ) 지우기
    .replace(/[ \t]*[|│┃¦][ \t]*/g, " ")
    .replace(/(^|[ \t])ㅣ(?=[ \t]|$)/gm, "$1")
    .replace(/[【\[［(]\s*갑\s*구\s*[】\]］)]/g, "【갑구】")
    .replace(/[【\[［(]\s*을\s*구\s*[】\]］)]/g, "【을구】")
    // OCR로 괄호가 사라진 제목: "갑 구 (소유권에 관한 사항)" / "을 구 (소유권 이외의 …)"
    .replace(/(^|\n)[ \t]*[|ㅣI]?[ \t]*갑[ \t]*구(?=[ \t]*[(（]?[ \t]*소유권[ \t]*에[ \t]*관한)/g, "$1【갑구】")
    .replace(/(^|\n)[ \t]*[|ㅣI]?[ \t]*을[ \t]*구(?=[ \t]*[(（]?[ \t]*소유권[ \t]*이외)/g, "$1【을구】");
}

// 주민등록번호·외국인등록번호, 휴대폰 번호를 가린다. 가린 개수도 돌려준다.
export function mask(text) {
  let count = 0;
  let out = (text || "").replace(/(\d{6})\s*-\s*([1-8])\d{6}(?!\d)/g, (_, a, b) => { count++; return `${a}-${b}******`; });
  out = out.replace(/(01[016789])[-\s.]?(\d{3,4})[-\s.]?(\d{4})(?!\d)/g, (m, a, _b, c) => {
    if (m.includes("*")) return m;
    count++; return `${a}-****-${c}`;
  });
  return { text: out, count };
}

function sections(text) {
  const idx = { 갑구: text.indexOf("【갑구】"), 을구: text.indexOf("【을구】") };
  if (idx.갑구 < 0 && idx.을구 < 0) return null;
  const order = Object.entries(idx).filter(([, v]) => v >= 0).sort((a, b) => a[1] - b[1]);
  const out = { 갑구: "", 을구: "" };
  order.forEach(([k, pos], i) => {
    const end = i + 1 < order.length ? order[i + 1][1] : text.length;
    out[k] = text.slice(pos + 4, end);
  });
  return out;
}

function entries(sec) {
  const parts = sec.split(/^\s*(\d+(?:-\d+)?)\s+(?=\S)/m);
  const out = [];
  for (let i = 1; i < parts.length - 1; i += 2) {
    const body = parts[i + 1].trim();
    if (!body || body.startsWith("순위번호") || body.startsWith("등기목적")) continue;
    out.push({ no: parts[i], text: body.split(/\s+/).join(" ") });
  }
  // 'N번…말소'가 가리키는 항목과 말소 항목 자체 표시
  const gone = new Set();
  for (const e of out) {
    const m = e.text.match(/^(\d+(?:-\d+)?)번.*말소/);
    if (m) { gone.add(m[1]); gone.add(e.no); }
  }
  return out.map((e) => ({ ...e, cancelled: gone.has(e.no) }));
}

// 미리 보기: 갑구·을구를 찾았는지, 항목 수, 말소 수
export function preview(text) {
  const s = sections(normalize(text));
  if (!s) return { found: false };
  const gap = entries(s.갑구);
  const eul = entries(s.을구);
  return {
    found: true,
    hasGap: normalize(text).includes("【갑구】"),
    hasEul: normalize(text).includes("【을구】"),
    gap, eul,
    cancelled: [...gap, ...eul].filter((e) => e.cancelled).length,
  };
}

// 원 단위 숫자 → "2억 4,000만 원"
export function wonText(n) {
  if (!n || n <= 0) return "";
  const eok = Math.floor(n / 1e8);
  const man = Math.floor((n % 1e8) / 1e4);
  const rest = n % 1e4;
  const parts = [];
  if (eok) parts.push(`${eok.toLocaleString("ko-KR")}억`);
  if (man) parts.push(`${man.toLocaleString("ko-KR")}만`);
  if (rest) parts.push(rest.toLocaleString("ko-KR"));
  return `${parts.join(" ")} 원`;
}
