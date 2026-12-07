import "./globals.css";
import TopBar from "../components/TopBar";
import TabBar from "../components/TabBar";
import BgCircles from "../components/BgCircles";

export const metadata = {
  title: "집문서 | 부동산 계약 서류 쉬운 해설",
  description: "등기부등본과 계약서 특약에서 확인할 내용을 쉬운 말로 정리하는 참고용 도구 (법률 자문 아님)",
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1f2d52",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>
        <BgCircles />
        <div className="shell">
          <TopBar />
          {children}
        </div>
        <TabBar />
      </body>
    </html>
  );
}
