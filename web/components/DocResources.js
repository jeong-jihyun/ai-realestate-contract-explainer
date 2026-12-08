
// 서류 준비하기: 진짜 등기부 발급 + 표준계약서 양식 (시험용 가짜 서류 내려받기는 사용자 요청으로 제거)
// 수수료·주소는 2026-12-08 확인 (대법원 수수료 규칙 개정, 2026-11-23 시행)
export default function DocResources({ className = "" }) {
  return (
    <details className={`card resources ${className}`}>
      <summary className="res-sum">
        <span><b className="h2" style={{ fontSize: 16 }}>서류 준비하기</b><span className="caption">진짜 등기부 발급 · 표준계약서 양식</span></span>
        <span className="chev" aria-hidden="true">▼</span>
      </summary>
      <div className="res-body">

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
