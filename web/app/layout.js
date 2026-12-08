import "./globals.css";
import TopBar from "../components/TopBar";
import TabBar from "../components/TabBar";

export const metadata = {
  title: "집문서 | 부동산 계약 서류 쉬운 해설",
  description: "등기부등본과 계약서 특약에서 확인할 내용을 쉬운 말로 정리하는 참고용 도구 (법률 자문 아님)",
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1f2d52",
  colorScheme: "only light",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <meta name="darkreader-lock" />
        {/* 폰에서 '데스크톱 사이트 보기'를 켜면 브라우저가 PC 신분표(UA)만 바꾸고 화면 너비는 폰 그대로인 경우가 많다.
            그럴 때 화면 너비를 PC 크기로 바꿔 PC 배치(상단 메뉴·2열)가 나오게 한다. */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var ua=navigator.userAgent||"";var touch=(navigator.maxTouchPoints||0)>0;var small=Math.min(screen.width,screen.height)<900;if(/Mobi|Android|iPhone|iPad/i.test(ua)||!touch||!small)return;document.documentElement.classList.add("desktop-mode");var W="width=1120";function apply(){var ms=document.querySelectorAll('meta[name="viewport"]');for(var k=0;k<ms.length;k++){if(ms[k].getAttribute("content")!==W)ms[k].setAttribute("content",W);}}apply();var mo=new MutationObserver(apply);mo.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["content"]});document.addEventListener("DOMContentLoaded",apply);window.addEventListener("load",function(){apply();setTimeout(function(){mo.disconnect();},3000);});}catch(e){}})();` }} />
      </head>
      <body>
        <div className="shell">
          <TopBar />
          {children}
        </div>
        <TabBar />
      </body>
    </html>
  );
}
