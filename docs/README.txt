# PRJ-0043 Mobile Deliverables

- Four Word design documents (API, UI, functional specification, design system)
- Standalone interactive HTML concept (mobile-first, responsive)
- PNG visual preview sheet

## Open the prototype
Open `모바일 인터랙티브 프로토타입 디자인 시안용.html` in a modern browser. It is self-contained and requires no build step.

## Important scope boundary
The source repository currently implements a Python CLI that parses user-provided registry text and contract clauses. It does not implement PDF/image OCR, LLM explanation, live registry/market-data lookup, mobile API, accounts, or cloud storage. The HTML is a front-end interaction concept with demo result data; file selection does not upload or analyze the file. Do not use the demo result for a real transaction.

## Existing rules retained in the design
- Split registry text into 갑구 / 을구
- Exclude deregistered entries from active-rights calculations
- Sum active mortgage maximum claim amounts
- Detect selected risk keywords
- Compare owner name and contract landlord name
- Check selected contract-clause phrases
- Example ratio rule: (active mortgage maximum claim total + deposit) / user-entered price; default warning threshold >70%, explicitly unvalidated in the source README

Version: v1.0 | Date: 2026-11-29
