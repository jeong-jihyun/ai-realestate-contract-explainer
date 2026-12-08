"""시험용 가짜 서류(등기사항전부증명서·임대차계약서)를 실제 양식처럼 표로 만들어 web/public/samples에 저장.
모든 이름·주소·금액은 지어낸 것. 실제 사람의 등기부를 넣지 않는다(CLAUDE.md)."""
from pathlib import Path
from playwright.sync_api import sync_playwright

import os
OUT = Path(os.environ.get("SAMPLE_OUT") or (Path(__file__).resolve().parent.parent / "samples_out"))
OUT.mkdir(parents=True, exist_ok=True)
CSS = """
body{font-family:'Noto Sans CJK KR','Malgun Gothic',sans-serif;margin:0;padding:28px 34px;color:#111;font-size:12.5px}
h1{text-align:center;font-size:20px;letter-spacing:6px;margin:0 0 4px}
.sub{text-align:center;font-size:11px;margin-bottom:10px}
.wm{position:fixed;top:40%;left:8%;font-size:64px;color:rgba(200,0,0,.10);transform:rotate(-25deg);font-weight:800;white-space:nowrap}
table{width:100%;border-collapse:collapse;margin:8px 0 14px}
th,td{border:1px solid #333;padding:5px 6px;vertical-align:top}
th{background:#eee;font-weight:700}
.sec{font-weight:800;font-size:14px;margin:12px 0 2px}
.strike td{text-decoration:line-through;color:#c00}
.foot{font-size:10.5px;margin-top:14px}
"""

REG = """
<div class=wm>예시 · 가짜 서류</div>
<h1>등기사항전부증명서(말소사항 포함)</h1>
<div class=sub>- 집합건물 -  (시험용 예시 · 실제 등기부가 아님)</div>
<div>[집합건물] 서울특별시 예시구 예시동 101-1 예시빌라 제3층 제302호 &nbsp; 고유번호 0000-0000-000000</div>
<div class=sec>【표제부】 (1동의 건물의 표시)</div>
<table><tr><th>표시번호</th><th>접수</th><th>소재지번,건물명칭 및 번호</th><th>건물내역</th></tr>
<tr><td>1</td><td>2016년4월1일</td><td>서울특별시 예시구 예시동 101-1 예시빌라</td><td>철근콘크리트구조 4층 다세대주택</td></tr></table>
<div class=sec>【갑구】 (소유권에 관한 사항)</div>
<table><tr><th>순위번호</th><th>등기목적</th><th>접수</th><th>등기원인</th><th>권리자 및 기타사항</th></tr>
<tr><td>1</td><td>소유권보존</td><td>2016년4월1일 제1001호</td><td></td><td>소유자 박예시 600101-******* 서울특별시 예시구</td></tr>
<tr><td>2</td><td>소유권이전</td><td>2021년6월15일 제2002호</td><td>2021년5월20일 매매</td><td>소유자 최가짜 700202-******* 서울특별시 예시구 거래가액 금 310,000,000원</td></tr>
<tr><td>3</td><td>가압류</td><td>2025년9월3일 제3003호</td><td>2025년9월1일 서울예시지방법원의 가압류결정</td><td>청구금액 금 45,000,000원 채권자 예시대부 주식회사</td></tr>
</table>
<div class=sec>【을구】 (소유권 이외의 권리에 관한 사항)</div>
<table><tr><th>순위번호</th><th>등기목적</th><th>접수</th><th>등기원인</th><th>권리자 및 기타사항</th></tr>
<tr class=strike><td>1</td><td>근저당권설정</td><td>2021년6월15일 제2003호</td><td>2021년6월15일 설정계약</td><td>채권최고액 금 156,000,000원 채무자 최가짜 근저당권자 예시은행 주식회사</td></tr>
<tr><td>2</td><td>근저당권설정</td><td>2023년2월10일 제2501호</td><td>2023년2월10일 설정계약</td><td>채권최고액 금 36,000,000원 채무자 최가짜 근저당권자 예시캐피탈 주식회사</td></tr>
<tr><td>3</td><td>1번근저당권설정등기말소</td><td>2024년3월5일 제2802호</td><td>2024년3월5일 해지</td><td></td></tr>
<tr><td>4</td><td>근저당권설정</td><td>2024년3월5일 제2803호</td><td>2024년3월5일 설정계약</td><td>채권최고액 금 132,000,000원 채무자 최가짜 근저당권자 예시저축은행</td></tr>
</table>
<div class=foot>-- 이 하 여 백 --<br>※ 시험용 예시 서류입니다. 실제 등기소에서 발급한 문서가 아니며 모든 이름·주소·금액은 지어낸 것입니다.</div>
"""

CON = """
<div class=wm>예시 · 가짜 서류</div>
<h1>주택임대차계약서</h1>
<div class=sub>(시험용 예시 · 실제 계약서가 아님)</div>
<table><tr><th>소재지</th><td>서울특별시 예시구 예시동 101-1 예시빌라 302호</td></tr>
<tr><th>임대할 부분</th><td>302호 전부 (전용 59㎡)</td></tr>
<tr><th>계약 종류</th><td>전세</td></tr>
<tr><th>보증금</th><td>금 이억원정 (₩200,000,000)</td></tr>
<tr><th>임대인</th><td>최가짜 (주소: 서울특별시 예시구)</td></tr>
<tr><th>임차인</th><td>홍길동 (주소: 경기도 예시시)</td></tr>
<tr><th>임대차기간</th><td>2027년 1월 10일부터 2029년 1월 9일까지 (24개월)</td></tr></table>
<div class=sec>특약사항</div>
<table><tr><td>
1. 임차인은 잔금 지급일에 전입신고와 확정일자를 받기로 한다.<br>
2. 임대인은 계약 만료 시 보증금을 지체 없이 반환한다.<br>
3. 현 시설 상태에서 임대차하며, 도배는 임대인이 입주 전에 해 준다.<br>
4. 반려동물은 키우지 않기로 한다.
</td></tr></table>
<div class=foot>※ 시험용 예시 서류입니다. 모든 이름·주소·금액은 지어낸 것입니다. 실제 계약은 법무부 주택임대차 표준계약서를 참고하세요.</div>
"""

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 900, "height": 1200})
    for name, body in (("sample-registry", REG), ("sample-lease", CON)):
        pg.set_content(f"<html><head><meta charset=utf-8><style>{CSS}</style></head><body>{body}</body></html>")
        pg.pdf(path=str(OUT / f"{name}.pdf"), format="A4", print_background=True)
        pg.screenshot(path=str(OUT / f"{name}.png"), full_page=True)
    b.close()
print("samples written to", OUT)
