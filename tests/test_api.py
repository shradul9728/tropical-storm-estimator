"""Tests for the FastAPI endpoints."""

from __future__ import annotations

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from storm_estimator.api.routes import router


@pytest.fixture
def client(sample_manifest_df, fake_image_dir) -> TestClient:
    """Create a test client with manifest loaded but no model.

    We build a minimal FastAPI app without the lifespan and set state
    attributes directly on app.state.
    """
    app = FastAPI()
    app.include_router(router)

    # Set state attributes directly (same keys the routes read via _get_attr)
    app.state.version = "0.1.0-test"
    app.state.manifest = sample_manifest_df
    app.state.image_root = str(fake_image_dir.parent)
    app.state.predictor = None
    app.state.loaded_at = "2024-01-01T00:00:00Z"
    app.state.checkpoint_path = ""

    # Add root endpoint for test
    @app.get("/")
    async def root():
        return {
            "service": "Storm Estimator API",
            "docs": "/docs",
            "health": "/health",
            "disclaimer": "Research estimate — not an official forecast",
        }

    return TestClient(app, raise_server_exceptions=False)


class TestHealthEndpoint:
    def test_health_ok(self, client: TestClient) -> None:
        resp = client.get("/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert "version" in data
        assert "timestamp" in data

    def test_model_not_loaded(self, client: TestClient) -> None:
        resp = client.get("/health")
        data = resp.json()
        assert data["model_loaded"] is False


class TestSamplesEndpoint:
    def test_list_samples(self, client: TestClient) -> None:
        resp = client.get("/api/v1/samples")
        assert resp.status_code == 200
        data = resp.json()
        assert "samples" in data
        assert "total" in data
        assert data["total"] == 15  # 3 storms × 5 samples

    def test_filter_by_storm(self, client: TestClient) -> None:
        resp = client.get("/api/v1/samples?storm_id=storm_A")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] == 5
        assert all(s["storm_id"] == "storm_A" for s in data["samples"])

    def test_pagination(self, client: TestClient) -> None:
        resp = client.get("/api/v1/samples?page=1&page_size=3")
        assert resp.status_code == 200
        data = resp.json()
        assert len(data["samples"]) == 3
        assert data["page"] == 1
        assert data["page_size"] == 3


class TestStormsEndpoint:
    def test_list_storms(self, client: TestClient) -> None:
        resp = client.get("/api/v1/storms")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] == 3


class TestSampleImageEndpoint:
    def test_get_image(self, client: TestClient) -> None:
        resp = client.get("/api/v1/samples/storm_A_img_0/image")
        assert resp.status_code == 200
        assert resp.headers["content-type"] in ("image/jpeg", "image/png")

    def test_not_found(self, client: TestClient) -> None:
        resp = client.get("/api/v1/samples/nonexistent/image")
        assert resp.status_code == 404


class TestRootEndpoint:
    def test_root(self, client: TestClient) -> None:
        resp = client.get("/")
        assert resp.status_code == 200
        data = resp.json()
        assert "disclaimer" in data


class TestPredictionsEndpoint:
    def test_no_model_returns_503(self, client: TestClient) -> None:
        resp = client.post(
            "/api/v1/predictions",
            json={"sample_ids": ["storm_A_img_0"]},
        )
        assert resp.status_code == 503
