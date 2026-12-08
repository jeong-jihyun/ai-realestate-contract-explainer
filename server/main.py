"""집문서 분석 서버 — 기존 realestate 패키지(갑구·을구 파싱, 말소 제외, 위험 규칙, 비율, 특약 점검)를 그대로 감싼 API.

지키는 것
- 받은 글은 분석에만 쓰고 저장하지 않으며, 원문을 로그에 남기지 않는다.
- 결과에는 항상 '법률 자문 아님' 문구와 한계를 붙인다.
- 위험 수준은 법률 판정이 아니라 '확인 우선순위'다.
"""
import os
import time
from collections import defaultdict, deque

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from server import ai
from realestate import analyze as az
from realestate import registry
from realestate.report import DISCLAIMER

RULE_VERSION = "default-v1"
MAX_TEXT = 50_000

app = FastAPI(title="집문서 분석 서버", version="0.2.0", docs_url="/docs", redoc_url=None)

_origins = [o.strip() for o in os.getenv("ALLOW_ORIGINS", "http://localhost:3000,http://localhost:3100").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_origin_regex=r"https://ai-realestate-contract-explai[a-z0-9-]*\.vercel\.app",
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
    max_age=600,
)

# 간단한 요청 제한: IP당 1분에 30번
_hits: dict[str, deque] = defaultdict(deque)
RATE_N, RATE_SEC = 30, 60


def _rate_ok(ip: str) -> bool:
    now, q = time.time(), _hits[ip]
    while q and now - q[0] > RATE_SEC:
        q.popleft()
    if len(q) >= RATE_N:
        return False
    q.append(now)
    return True


# 항목별 '확인할 질문'과 규칙 코드 (설계서 FindingCard: 이유 → 원문 위치 → 확인 질문)
CODES = {
    "경매개시결정": ("R-GAP-AUCTION", "경매 절차가 진행 중인지, 취하·종결됐는지 법원 사건번호로 확인했나요?"),
    "가압류": ("R-GAP-PROVISIONAL-ATTACHMENT", "가압류 채권자·청구금액·말소 계획을 확인했나요? 잔금 전에 말소되나요?"),
    "압류": ("R-GAP-ATTACHMENT", "어느 기관이 왜 압류했는지, 체납액과 해제 시점을 확인했나요?"),
    "가처분": ("R-GAP-INJUNCTION", "어떤 다툼 때문에 가처분이 걸렸는지 확인했나요?"),
    "가등기": ("R-GAP-PROVISIONAL-REG", "가등기 권리자와 본등기 가능성을 확인했나요?"),
    "신탁": ("R-GAP-TRUST", "신탁회사의 동의서와 계약 권한을 확인했나요?"),
    "예고등기": ("R-GAP-NOTICE", "진행 중인 소송 내용을 확인했나요?"),
    "근저당권": ("R-EUL-MORTGAGE", "잔금과 동시에 말소되는지, 실제 남은 대출금은 얼마인지 확인했나요?"),
    "전세권": ("R-EUL-JEONSE", "기존 전세권이 언제 끝나고 말소되는지 확인했나요?"),
    "임차권등기": ("R-EUL-LEASE-REG", "앞 세입자의 보증금이 돌려받아졌는지 확인했나요?"),
    "지상권": ("R-EUL-SURFACE", "지상권 내용과 집 사용에 미치는 영향을 확인했나요?"),
    "빚+보증금 비율": ("R-RATIO", "실제 시세와 선순위 보증금을 넣으면 비율이 얼마인지 확인했나요?"),
    "소유자 비교 안 함": ("R-OWNER-NOT-COMPARED", "계약하는 사람이 등기부 소유자 본인인가요? 신분증과 등기부 이름을 대조했나요? 대리인이면 위임장·인감증명서를 확인했나요?"),
    "소유자 확인 불가": ("R-OWNER-UNREAD", "등기부 원본에서 현재 소유자 이름을 직접 확인했나요? 계약서 임대인과 같은 사람인가요?"),
    "소유자 불일치": ("R-OWNER-MISMATCH", "소유자 본인 계약인가요? 대리라면 위임장·인감증명을 확인했나요?"),
}
SEVERITY = {"매우 높음": "very-high", "높음": "high", "중간": "medium", "참고": "reference"}
LIMITATIONS = [
    "사용자가 넣은 글만 규칙으로 읽었습니다. 등기소에서 직접 가져오지 않습니다.",
    "시세·선순위 임차보증금·세금 체납·건축물대장은 확인하지 않습니다.",
    "근저당 채권최고액은 실제 남은 대출금과 다릅니다.",
    "비율 기준(기본 70% 초과)과 위험 단어 목록은 전문가 검토를 받지 않은 예시 기준입니다.",
    "법률·부동산 전문가의 자문이 아닙니다.",
]


class AnalyzeIn(BaseModel):
    registryText: str = Field(..., min_length=1, max_length=MAX_TEXT, description="등기부등본 글(갑구·을구 포함)")
    contractText: str | None = Field(None, max_length=MAX_TEXT, description="계약서 특약 글")
    price: int | None = Field(None, gt=0, le=1_000_000_000_000, description="집값(원)")
    deposit: int = Field(0, ge=0, le=1_000_000_000_000, description="보증금(원)")
    landlordName: str | None = Field(None, max_length=60)
    ratioLimit: float = Field(0.70, gt=0, lt=1.5)


def client_ip(request: Request) -> str:
    return (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "?")).split(",")[0].strip()


@app.middleware("http")
async def limit(request: Request, call_next):
    if request.url.path.startswith("/api/") and request.method == "POST":
        ip = client_ip(request)
        if not _rate_ok(ip):
            return JSONResponse(status_code=429, content={"code": "RATE_LIMITED", "message": "요청이 너무 많아요. 1분 뒤 다시 시도해 주세요."})
    return await call_next(request)


@app.get("/")
def root():
    return {"service": "집문서 분석 서버", "status": "ok", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok", "ruleVersion": RULE_VERSION}


@app.post("/api/v1/analyze")
def analyze(body: AnalyzeIn):
    try:
        reg = registry.parse(body.registryText)
    except registry.RegError as e:
        raise HTTPException(status_code=422, detail={"code": "REGISTRY_FORMAT", "message": str(e)})
    landlord = (body.landlordName or "").strip() or None
    res = az.analyze(reg, body.price, body.deposit, landlord, body.ratioLimit)
    if not landlord:
        # 임대인 이름을 비우면 가장 중요한 '소유자 본인 확인'을 조용히 건너뛰지 않고 알린다
        who = f"등기부 소유자({res['owner']})" if res["owner"] else "등기부 소유자"
        res["findings"].append({"where": "갑구", "kind": "소유자 비교 안 함", "level": "중간",
                                "why": f"계약서 임대인 이름을 넣지 않아 {who}와 같은 사람인지 비교하지 않았어요. 계약 상대가 소유자 본인인지 꼭 확인하세요."})
        res["findings"].sort(key=lambda f: az.level_rank(f["level"]))
    elif not res["owner"]:
        # 소유자를 읽지 못하면 비교를 조용히 건너뛰지 않고 확인 항목으로 알린다
        res["findings"].append({"where": "갑구", "kind": "소유자 확인 불가", "level": "중간",
                                "why": "등기부 글에서 현재 소유자 이름을 읽지 못해 계약서 임대인과 비교하지 못했어요. 원본에서 직접 확인해 주세요."})
        res["findings"].sort(key=lambda f: az.level_rank(f["level"]))
    findings = []
    for f in res["findings"]:
        code, q = CODES.get(f["kind"], ("R-OTHER", "원문과 최신 등기부로 다시 확인했나요?"))
        findings.append({
            "code": code, "severity": SEVERITY[f["level"]], "level": f["level"],
            "title": f["kind"], "where": f["where"], "plainLanguage": f["why"], "question": q,
        })
    missing = az.special_terms(body.contractText) if body.contractText and body.contractText.strip() else None
    top = findings[0]["severity"] if findings else None
    return {
        "ruleVersion": RULE_VERSION,
        "summary": {
            "level": "review_required" if top in ("very-high", "high") else ("check" if findings else "no_rule_hit"),
            "owner": res["owner"],
            "mortgageAmount": res["mortgage"],
            "ratio": res["ratio"], "ratioLimit": body.ratioLimit, "ratioWarn": res["ratio_warn"],
            "ownerMismatch": res["owner_mismatch"],
            "counts": {k: sum(1 for f in findings if f["severity"] == k) for k in SEVERITY.values()},
        },
        "entries": {"gap": reg["gap"], "eul": reg["eul"]},
        "findings": findings,
        "missingClauses": missing,
        "limitations": LIMITATIONS,
        "noHitNote": None if findings else "규칙에 걸린 항목이 없습니다. 그래도 안전하다는 뜻은 아닙니다.",
        "disclaimer": DISCLAIMER,
    }


# ---------- AI 쉬운 해설 (Gemini 무료, 사용자 동의 건만) ----------
class AiIn(BaseModel):
    consent: bool = Field(..., description="사용자가 이번 분석 건의 AI 전송에 동의했는지")
    analysis: dict
    registryText: str = Field(..., min_length=1, max_length=MAX_TEXT)
    contractText: str | None = Field(None, max_length=MAX_TEXT)
    role: str = Field("임차인(세입자)", max_length=30)


class ChatIn(AiIn):
    question: str = Field(..., min_length=1, max_length=1000)
    history: list[dict] = Field(default_factory=list, max_length=20)


def _ai_guard(body: AiIn):
    if not body.consent:
        raise HTTPException(status_code=400, detail={"code": "NO_CONSENT", "message": "AI로 보내기 전에 동의가 필요해요."})


@app.get("/api/v1/ai/status")
def ai_status(request: Request):
    key = os.getenv("GEMINI_API_KEY", "").strip()
    return {"configured": bool(key), "keyType": ("AQ" if key.startswith("AQ.") else "AIza" if key.startswith("AIza") else "other") if key else None,
            "remainingToday": ai.remaining(client_ip(request)), "perDay": ai.PER_IP_DAY, "lastError": ai.LAST_ERROR or None}


@app.get("/api/v1/ai/selftest")
def ai_selftest():
    return ai.selftest()


@app.post("/api/v1/ai/explain")
def ai_explain(body: AiIn, request: Request):
    _ai_guard(body)
    try:
        out, model = ai.explain(client_ip(request), body.analysis, body.registryText, body.contractText, body.role)
    except ai.AiError as e:
        raise HTTPException(status_code=e.status, detail={"code": e.code, "message": e.message})
    return {**out, "model": model, "remainingToday": ai.remaining(client_ip(request)),
            "notice": "AI가 만든 참고 설명이에요. 틀릴 수 있으니 원문과 전문가 확인이 필요해요. 법률 자문이 아닙니다."}


@app.post("/api/v1/ai/chat")
def ai_chat(body: ChatIn, request: Request):
    _ai_guard(body)
    try:
        text, model = ai.chat(client_ip(request), body.analysis, body.registryText, body.contractText, body.role, body.question, body.history)
    except ai.AiError as e:
        raise HTTPException(status_code=e.status, detail={"code": e.code, "message": e.message})
    return {"answer": text, "model": model, "remainingToday": ai.remaining(client_ip(request))}
