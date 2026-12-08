import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mask, normalize, preview, wonText } from "../lib/registry.js";

const SAMPLE = readFileSync(new URL("../../sample/deungibu.txt", import.meta.url), "utf8");

test("예시 등기부 미리 보기: 서버(registry.py)와 같은 항목 수·말소", () => {
  const p = preview(SAMPLE);
  assert.equal(p.found, true);
  assert.equal(p.gap.length, 3);
  assert.equal(p.eul.length, 4);
  assert.equal(p.cancelled, 2); // 을구 1번(말소 대상) + 3번(말소 항목)
});

test("갑구·을구 표기 맞추기", () => {
  assert.equal(normalize("[ 갑 구 ] x ［을구］"), "【갑구】 x 【을구】");
  assert.equal(preview("아무 글").found, false);
  // OCR로 괄호가 사라진 제목도 알아듣기
  const ocr = "갑 구 (소유권에 관한 사항)\n1 소유권이전 소유자 홍길동\n을구 ( 소유권 이외의 권리에 관한 사항)\n1 근저당권설정 채권최고액 금 1,000원";
  const p = preview(ocr);
  assert.equal(p.found, true);
  assert.equal(p.gap.length, 1);
  assert.equal(p.eul.length, 1);
});

test("OCR 표 테두리 글자 정리", () => {
  const t = "[갑구】 (소유권에 관한 사항)\n1 소유권 |2016년4월1일 ㅣ 소유자 홍길동\n[을구】\n2 |근저당권설정 _ | 2023년 ㅣ채권최고액 금 36,000,000원";
  const n = normalize(t);
  assert.ok(!/[|]/.test(n));
  assert.ok(n.includes("ㅣ채권최고액")); // 글자에 붙은 ㅣ는 건드리지 않음(오인식 가능성 있으나 의미 보존)
  const p = preview(t);
  assert.equal(p.gap.length, 1);
  assert.equal(p.eul.length, 1);
});

test("주민번호·휴대폰 가리기", () => {
  const m = mask("소유자 홍길동 800101-1234567 연락처 010-1234-5678");
  assert.equal(m.count, 2);
  assert.ok(m.text.includes("800101-1******"));
  assert.ok(m.text.includes("010-****-5678"));
  assert.equal(mask(m.text).count, 0); // 이미 가린 건 다시 세지 않음
  assert.equal(mask("채권최고액 금 96,000,000원").count, 0); // 금액은 건드리지 않음
});

test("금액 읽기", () => {
  assert.equal(wonText(240000000), "2억 4,000만 원");
  assert.equal(wonText(100000000), "1억 원");
});

test("작은 캡처 OCR: 찌꺼기가 붙은 갑구·을구 제목도 찾고, 각주 줄은 제목으로 보지 않는다", () => {
  const t = "0 . 갑       구 기    < 소유견에 컨한 사항 >\n1 소유권보존\n69      을          구 기      ( 소유권 이외의 권리에 관한 사항 )\n1 전세권설정\n* 기록된 사항이 없는 갑구 또는 을구는 생략함.";
  const n = normalize(t);
  assert.ok(n.startsWith("【갑구】"));
  assert.ok(n.includes("\n【을구】"));
  assert.ok(n.includes("없는 갑구 또는 을구"));
});
