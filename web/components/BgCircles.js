// 배경 장식: 크기·위치·색이 제각각인 원. 화면 읽기 프로그램에는 숨김.
const CIRCLES = [
  // [클래스, 왼쪽, 위, 지름]  (vw/vh 기준으로 화면 크기에 맞춰 흩어짐)
  ["c-yellow", "-9vw", "6vh", "38vmin"],
  ["c-navy", "68vw", "-5vh", "30vmin"],
  ["c-ivory", "80vw", "22vh", "17vmin"],
  ["c-ring-y", "12vw", "38vh", "9vmin"],
  ["c-navy", "-6vw", "58vh", "22vmin"],
  ["c-yellow", "74vw", "52vh", "13vmin"],
  ["c-ivory", "40vw", "72vh", "26vmin"],
  ["c-navy", "86vw", "78vh", "34vmin"],
  ["c-ring-y", "58vw", "33vh", "5vmin"],
  ["c-yellow", "20vw", "88vh", "11vmin"],
];

export default function BgCircles() {
  return (
    <div className="bg-circles" aria-hidden="true">
      {CIRCLES.map(([c, l, t, d], i) => (
        <span key={i} className={c} style={{ left: l, top: t, width: d, height: d }} />
      ))}
    </div>
  );
}
