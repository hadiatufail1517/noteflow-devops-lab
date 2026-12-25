# NoteFlow DevOps Lab

A DevOps deployment package built around the supplied NoteFlow project for CSC336. It defines three communicating application services (React/Nginx web, Express API, and a separately authenticated Express notification service) backed by PostgreSQL.

## Project layout

- `Jenkinsfile` — GitHub webhook-triggered checkout, builds, API tests, Selenium functional tests, DockerHub publication, Minikube deployment, monitoring, and smoke check.
- `backend/`, `notifications/`, `frontend/` — service source and Dockerfiles.
- `k8s/` — PV/PVC, Deployments, Services, probes, resource limits, rolling updates, and API HPA.
- `monitoring/` — Prometheus configuration and Kubernetes Prometheus/Grafana resources with a provisioned dashboard.
- `tests/` — API/metrics checks and a Selenium landing page test.
- `scripts/` — Minikube setup, load generator, recovery/scaling demos, and guarded cleanup.
- `REPORT.md` — lab report with architecture, procedures, results table, and fields for actual screenshots and measured values.

## Quick local setup

Requirements: Docker Desktop, Node 20, Python 3.12.

```powershell
$env:AUTH_SECRET = 'replace-with-a-long-random-secret'
docker compose up --build -d
python -m pip install -r requirements-dev.txt
pytest -q tests
```

Open the web app at `http://localhost:8080`, API health at `http://localhost:5000/health`, Prometheus at `http://localhost:9090`, and Grafana at `http://localhost:3001`.

## Minikube and Jenkins

See `REPORT.md` for cluster prerequisites, Jenkins credentials, webhook URL, deployment commands, scaling/recovery demonstrations, screenshots to capture, and cleanup instructions. Set Jenkins credentials `dockerhub`, `noteflow-auth-secret`, and `gemini-api-key`; configure a GitHub webhook to `https://<jenkins-host>/github-webhook/`. Jenkins must be able to reach the Minikube Kubernetes API.

Kubernetes resource metrics and the Grafana dashboard are intended for the Kubernetes install. Record actual Jenkins, HPA, Prometheus, and Grafana observations in `REPORT.md` after running the lab; this repository does not claim live cluster results.

## Images

The pipeline publishes `docker.io/hadiatufail1517/noteflow-api`, `docker.io/hadiatufail1517/noteflow-notifications`, and `docker.io/hadiatufail1517/noteflow-web` with build-specific tags.
