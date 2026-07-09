import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.core.rate_limit import RateLimiterMiddleware

def test_rate_limiter_middleware():
    # Instantiate isolated app with a very small rate limit (2 requests per minute)
    app = FastAPI()
    app.add_middleware(RateLimiterMiddleware, requests_per_minute=2, exclude_paths=[])

    @app.get("/test-endpoint")
    def dummy_route():
        return {"status": "ok"}

    client = TestClient(app)

    # First request: ok
    response_1 = client.get("/test-endpoint")
    assert response_1.status_code == 200

    # Second request: ok
    response_2 = client.get("/test-endpoint")
    assert response_2.status_code == 200

    # Third request: should hit rate limit (429)
    response_3 = client.get("/test-endpoint")
    assert response_3.status_code == 429
    assert response_3.json() == {"detail": "Too many requests. Please try again after some time."}
