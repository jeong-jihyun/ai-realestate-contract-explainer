import Link from "next/link";
import Icon from "../components/Icon";

// UI-01 홈
const STEPS = [
  ["서류 준비", "등기부등본 글과 계약서 특약을 붙여 넣거나 PDF·사진을 올려요."],
  ["거래 조건 입력", "집값, 보증금, 계약서의 임대인 이름을 넣어요."],
  ["읽은 내용 확인", "자동으로 읽은 내용이 원문과 같은지 직접 확인해요."],
  ["결과 확인", "확인이 필요한 항목을 우선순위대로 살펴봐요."],
];

export default function Home() {
  return (
    <main className="page">
      <p className="eyebrow">Real estate document guide</p>
      <h1 className="display">복잡한 계약 서류,<br />핵심부터 확인하세요.</h1>
      <p className="small" style={{ margin: "0 0 8px" }}>
        등기부와 계약서에서 확인할 내용을 쉬운 말로 정리합니다.
      </p>

      <section className="card card-hero" aria-labelledby="new-analysis">
        <span className="hero-dot" aria-hidden="true" style={{ width: 120, height: 120, right: -34, top: -40, background: "rgba(246,201,74,0.9)" }} />
        <span className="hero-dot" aria-hidden="true" style={{ width: 54, height: 54, right: 70, top: 46, border: "2px solid rgba(236,227,200,0.5)" }} />
        <span className="hero-dot" aria-hidden="true" style={{ width: 22, height: 22, left: "58%", bottom: 18, background: "rgba(246,201,74,0.5)" }} />
        <p className="caption" style={{ margin: 0 }}>새로운 계약 검토</p>
        <h2 id="new-analysis" className="h2" style={{ fontSize: 20, lineHeight: "28px", margin: "8px 0 16px" }}>
          등기부와 특약을<br />한 번에 확인해 보세요.
        </h2>
        <Link href="/analyze" className="btn btn-accent">
          분석 시작하기 <Icon name="arrow" size={20} />
        </Link>
      </section>

      <div className="disclaimer" role="note">
        <b>꼭 읽어 주세요</b>
        분석 결과는 참고 정보이며 법률·부동산 전문가의 자문이 아닙니다. 확인할 항목이 없다고 나와도 안전하다는 뜻은 아닙니다.
      </div>

      <div className="section-head">
        <h2 className="h2">최근 분석</h2>
        <Link href="/me" className="caption" style={{ color: "var(--brand-700)", fontWeight: 700, padding: "12px 0" }}>전체 보기</Link>
      </div>
      <div className="card empty">
        <div className="icon-circle"><Icon name="doc" size={26} /></div>
        <p className="small" style={{ margin: 0 }}>아직 분석한 서류가 없어요.<br />분석 기록은 이 기기에만 저장돼요.</p>
      </div>

      <div className="section-head"><h2 className="h2">분석 진행 순서</h2></div>
      <section className="card" style={{ padding: "4px 18px" }}>
        <ol className="steps">
          {STEPS.map(([t, d], i) => (
            <li key={t}>
              <span className="step-num" aria-hidden="true">{i + 1}</span>
              <div>
                <b className="body">{t}</b>
                <p className="small" style={{ margin: "2px 0 0" }}>{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="section-head"><h2 className="h2">이 도구가 하지 않는 것</h2></div>
      <section className="card">
        <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
          <li>등기소·시세·건축물대장을 직접 조회하지 않아요.</li>
          <li>선순위 임차보증금·세금 체납은 확인하지 못해요.</li>
          <li>계약해도 되는지 판단하지 않아요. 전문가와 꼭 확인하세요.</li>
        </ul>
      </section>
    </main>
  );
}
