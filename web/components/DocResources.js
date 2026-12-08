import Icon from "./Icon";

// 서류 준비하기: 시험용 예시 서류 받기 + 진짜 등기부 발급 + 표준계약서 양식
// 수수료·주소는 2026-12-08 확인 (대법원 수수료 규칙 개정, 2026-11-23 시행)
const SAMPLES = [
  ["/samples/sample-registry.pdf", "예시_등기사항전부증명서.pdf", "등기부 PDF", "가압류·근저당·말소"],
  ["/samples/sample-registry.png", "예시_등기사항전부증명서.png", "등기부 사진", "글자 읽기 시험"],
  ["/samples/sample-lease.pdf", "예시_임대차계약서.pdf", "계약서 PDF", "특약 일부 빠짐"],
  ["/samples/sample-lease.png", "예시_임대차계약서.png", "계약서 사진", "글자 읽기 시험"],
];

export default function DocResources({ className = "" }) {
  return (
    <details className={`card resources ${className}`}>
      <summary className="res-sum">
        <span><b className="h2" style={{ fontSize: 16 }}>서류 준비하기</b><span className="caption">시험용 가짜 서류 · 진짜 등기부 발급 · 표준계약서</span></span>
        <span className="chev" aria-hidden="true">▼</span>
      </summary>
      <div className="res-body">

      <p className="label">시험용 예시 서류 받기 <span className="demo-label">가짜 서류</span></p>
      <p className="caption" style={{ margin: "0 0 8px" }}>실제 양식처럼 만든 가짜 서류예요. 받은 뒤 위의 "PDF·사진 파일 선택"으로 넣어 시험해 보세요.</p>
      <div className="dl-grid">
        {SAMPLES.map(([href, name, t, d]) => (
          <a key={href} className="dl-item" href={href} download={name}>
            <Icon name="doc" size={20} />
            <span><b>{t}</b><span className="caption">{d}</span></span>
          </a>
        ))}
      </div>

      <p className="label">진짜 등기부등본 발급 (대법원 인터넷등기소)</p>
      <p className="caption" style={{ margin: "0 0 8px" }}>
        주소로 검색해 '열람'하거나 '발급'한 뒤 PDF로 저장하면 여기에 넣을 수 있어요. 수수료(2026년 11월 23일부터): 인터넷 열람 1,100원 · 발급 1,400원, 결제는 등기소 사이트에서 해요.
      </p>
      <a className="btn btn-secondary ext" href="https://www.iros.go.kr" target="_blank" rel="noopener noreferrer">인터넷등기소 열기 ↗</a>

      <p className="label">주택임대차 표준계약서 양식 (법무부)</p>
      <p className="caption" style={{ margin: "0 0 8px" }}>2023년 10월 6일 개정판. 법무부 자료실에서 PDF(원본게시용)·한글(사용용) 파일을 받을 수 있어요.</p>
      <a className="btn btn-secondary ext" href="https://www.moj.go.kr/bbs/moj/118/575868/artclView.do" target="_blank" rel="noopener noreferrer">법무부 표준계약서 받기 ↗</a>
      </div>
    </details>
  );
}
