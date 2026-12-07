"use client";
import { wonText } from "../lib/registry";

// 원 단위 금액 입력: 숫자 키패드, 천 단위 콤마, 아래에 '2억 원'처럼 읽기 쉬운 표시
export default function MoneyField({ id, label, value, onChange, help, error, optional }) {
  const shown = value ? Number(value).toLocaleString("ko-KR") : "";
  return (
    <div className={`field${error ? " has-error" : ""}`}>
      <label htmlFor={id}>
        {label} {optional && <span className="caption">(선택)</span>}
      </label>
      <div className="money-wrap">
        <input
          id={id} inputMode="numeric" autoComplete="off" placeholder="0"
          value={shown}
          aria-describedby={`${id}-help`}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            const digits = e.target.value.replace(/[^\d]/g, "").slice(0, 13);
            onChange(digits ? Number(digits) : "");
          }}
        />
        <span className="unit" aria-hidden="true">원</span>
      </div>
      <small id={`${id}-help`}>
        {error ? <span className="err">{error}</span> : value ? <b className="won-read">{wonText(value)}</b> : help}
      </small>
    </div>
  );
}
