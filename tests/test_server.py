"""분석 서버 시험 (가짜 샘플만 사용)."""
from pathlib import Path

from fastapi.testclient import TestClient

from server.main import app

c = TestClient(app)
REG = Path(__file__).resolve().parent.parent.joinpath("sample/deungibu.txt").read_text(encoding="utf-8")
SPC = Path(__file__).resolve().parent.parent.joinpath("sample/special_terms.txt").read_text(encoding="utf-8")


def test_health():
    r = c.get("/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"


def test_analyze_sample():
    r = c.post("/api/v1/analyze", json={"registryText": REG, "contractText": SPC, "price": 200_000_000, "deposit": 100_000_000, "landlordName": "이영희"})
    j = r.json()
    assert r.status_code == 200
    assert j["summary"]["owner"] == "이영희"
    assert j["summary"]["mortgageAmount"] == 84_000_000  # 1번 말소 제외: 2400만 + 6000만
    assert j["summary"]["ratioWarn"] is True
    assert j["findings"][0]["severity"] in ("very-high", "high")
    assert all(f["question"] for f in j["findings"])
    assert "자문" in j["disclaimer"]
    assert set(j["missingClauses"]) == {"근저당 말소·유지 조건", "잔금일 권리 유지"}


def test_owner_mismatch_first():
    j = c.post("/api/v1/analyze", json={"registryText": REG, "landlordName": "박민수"}).json()
    assert j["findings"][0]["code"] == "R-OWNER-MISMATCH"


def test_bad_format_and_validation():
    r = c.post("/api/v1/analyze", json={"registryText": "아무 글"})
    assert r.status_code == 422 and r.json()["detail"]["code"] == "REGISTRY_FORMAT"
    assert c.post("/api/v1/analyze", json={"registryText": REG, "price": -1}).status_code == 422


def test_cors_vercel():
    r = c.options("/api/v1/analyze", headers={"Origin": "https://ai-realestate-contract-explainer.vercel.app", "Access-Control-Request-Method": "POST"})
    assert r.headers.get("access-control-allow-origin") == "https://ai-realestate-contract-explainer.vercel.app"


def test_owner_split_by_ocr_and_unread():
    ocr = "【갑구】\n1 소유권 2021년6월15일 제2002호 소유자 최가짜 700202-*******\n이전 제2002호\n【을구】\n1 근저당권설정 채권최고액 금 1,000원"
    j = c.post("/api/v1/analyze", json={"registryText": ocr, "landlordName": "최가짜"}).json()
    assert j["summary"]["owner"] == "최가짜" and not j["summary"]["ownerMismatch"]
    j = c.post("/api/v1/analyze", json={"registryText": "【갑구】\n1 가압류 청구금액 금 1,000원\n【을구】", "landlordName": "최가짜"}).json()
    assert any(f["code"] == "R-OWNER-UNREAD" for f in j["findings"])


def test_no_landlord_flagged():
    j = c.post("/api/v1/analyze", json={"registryText": REG, "price": 500_000_000, "deposit": 200_000_000}).json()
    f = [x for x in j["findings"] if x["code"] == "R-OWNER-NOT-COMPARED"]
    assert f and "이영희" in f[0]["plainLanguage"] and f[0]["severity"] == "medium"
