import os

import pytest
import requests


BASE_URL = os.getenv("NOTEFLOW_API_URL", "http://127.0.0.1:5000")


def test_health_reports_database():
    response = requests.get(f"{BASE_URL}/health", timeout=5)
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "OK"
    assert body["database"] in {"sqlite", "postgres"}


def test_metrics_endpoint_exposes_prometheus_format():
    response = requests.get(f"{BASE_URL}/metrics", timeout=5)
    assert response.status_code == 200
    assert "noteflow_process_uptime_seconds" in response.text
    assert "noteflow_http_requests_total" in response.text


@pytest.mark.parametrize("path", ["/health", "/metrics"])
def test_probe_endpoints_are_available(path):
    response = requests.get(f"{BASE_URL}{path}", timeout=5)
    assert response.ok
