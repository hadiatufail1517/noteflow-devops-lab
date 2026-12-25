# CSC336 DevOps Lab Project: NoteFlow Deployment and Monitoring

> **Submission status:** The implementation is prepared for an AWS EC2 host running Jenkins and Minikube. The EC2 deployment and measured results are pending AWS access. Replace every `[record ...]` field with evidence from the live run; do not present estimates as measured results.

## 1. Application and architecture

NoteFlow is the supplied React and Express note-taking application. It is deployed as three communicating application services: the React/Nginx web service, Express API service, and a separate notification query service. Both backend services use PostgreSQL for persistence. The browser calls the API through Nginx `/api` and the notification service through `/notifications-api`; the notification service validates the same JWT signing secret before returning a user's notifications. Gemini-backed AI features use the `LLM_API_KEY` secret when configured.

```text
Browser -> noteflow-web (React + Nginx) -> noteflow-api (Express) --------> postgres (PVC)
                      |                       |                            ^
                      +-> noteflow-notifications (Express + JWT) ----------+
                                      /metrics -> Prometheus -> Grafana dashboard
```

The Kubernetes resources live in `k8s/app.yaml`: separate Deployments and Services for web, API, notifications, and PostgreSQL; a PVC for database files; probes, CPU/memory requests and limits; rolling updates; and an API HPA (2–6 replicas at 60% requested CPU). Monitoring resources and provisioning are in `monitoring/`.

## 2. Infrastructure and tools

The target lab environment is an Ubuntu EC2 instance in AWS running Jenkins, Docker, Minikube, kubectl, and metrics-server. Use an instance with at least 2 vCPUs and 8 GiB RAM so Jenkins builds, functional tests, and Minikube can share resources. Restrict SSH ingress to the administrator's address. Jenkins needs a reachable HTTPS endpoint for GitHub webhooks; do not expose its HTTP port with administrator credentials over the public internet. Configure GitHub webhook delivery to `https://<jenkins-host>/github-webhook/`, enable the GitHub hook trigger, and add Jenkins credentials IDs `dockerhub`, `noteflow-auth-secret`, and `gemini-api-key`. The EC2 host also needs the DockerHub username `hadiatufail1517` in the image references. Record the selected AWS region, instance type, public endpoint method, and actual costs in the final report.

## 3. CI/CD stages

1. **Checkout** prints repository, branch, and commit status.
2. **Build services** builds API, notifications, and web images.
3. **Unit and API tests** starts PostgreSQL/API, executes pytest health and metrics checks, and publishes JUnit XML. A failing command stops later stages.
4. **Functional tests** runs Selenium headless Chrome against the Compose app and publishes JUnit plus failure screenshots. A failure blocks publication and deployment.
5. **Publish images** tags and pushes the tested API, notifications, and web images to DockerHub.
6. **Deploy to Minikube** creates the namespace and secret, applies manifests, updates image tags, and waits for rollouts.
7. **Deploy monitoring** applies Prometheus/Grafana resources and waits for their rollouts.
8. **Smoke test** checks the API health endpoint from inside the cluster.

Dockerfiles are `backend/Dockerfile` and `frontend/Dockerfile`. The first builds the Express service; the second compiles React and serves it using Nginx. PostgreSQL uses the official image.

## 4. Reproduction steps

1. Launch an Ubuntu EC2 instance in the chosen AWS region with at least 2 vCPUs and 8 GiB RAM. Record its instance ID and type. Keep SSH limited to your administrator IP; set up Jenkins with HTTPS before configuring the public GitHub webhook.
2. Install Java 21, Jenkins, Docker, kubectl, and Minikube on that instance. Start Minikube with the Docker driver and enable metrics-server (`minikube addons enable metrics-server`). Jenkins and Minikube should run on the same host for this lab pipeline.
3. Install Jenkins Git, Pipeline, Docker Pipeline, GitHub, and JUnit plugins. Configure credentials IDs `dockerhub`, `noteflow-auth-secret`, and `gemini-api-key`. Create a Pipeline job pointing at this repository's `Jenkinsfile` and add a GitHub push webhook to the HTTPS Jenkins endpoint.
4. Run the pipeline. It builds and tests the services, publishes DockerHub images, deploys NoteFlow to Minikube, and deploys monitoring.
5. From the EC2 host, open the NodePorts via SSH port forwarding or a narrowly scoped security group rule: web `30080`, Prometheus `30090`, Grafana `30300`. Do not open the database port publicly. Grafana starts with the lab password `change-this-password`; change it on first login.

## 5. Functional and operational verification

Run `python -m pip install -r requirements-dev.txt`, then `pytest -q tests` with API at `http://127.0.0.1:5000`. Run `pytest -q tests/functional` with the web app at port 8080 and Chrome/ChromeDriver installed. Failed Selenium cases save PNGs under `screenshots/`.

Verify deployment, service access, PVC binding, and HPA:

```powershell
kubectl -n noteflow get deploy,svc,pvc,hpa,pods
kubectl -n noteflow rollout status deployment/noteflow-api
kubectl -n noteflow run curl-check --rm -i --restart=Never --image=curlimages/curl:8.11.1 -- curl -fsS http://noteflow-api:5000/health
```

To demonstrate fault recovery, run `./scripts/demo_recovery.ps1`, capture the deleted pod and replacement pod. To demonstrate rolling updates, push a change, observe `kubectl -n noteflow rollout status deployment/noteflow-api`, and continuously request `/health` during rollout. The recovery script and load script are demonstrations; their output must be captured during a live cluster run.

## 6. Workload and scaling evaluation

The HPA requires metrics-server. Open another terminal, run a baseline and then increasing workloads against the API:

```powershell
python scripts/load_test.py --url http://127.0.0.1:5000/health --users 5 --requests 300
kubectl -n noteflow get hpa,pods -w
python scripts/load_test.py --url http://127.0.0.1:5000/health --users 50 --requests 5000
```

Use a port-forward (`kubectl -n noteflow port-forward service/noteflow-api 5000:5000`) if testing from the host. Record the exact command, start/end time, request count, failures, throughput, mean and p95 response time, CPU, memory, HPA target, desired/current/ready replicas, and observation window in the table. Wait a few minutes after load ends to observe scale down. The simple test targets the health endpoint and is not a substitute for user-authenticated note workflow load.

| Run | Concurrent users | Requests | Throughput (req/s) | Mean (ms) | p95 (ms) | API CPU / memory | API replicas |
|---|---:|---:|---:|---:|---:|---|---:|
| Baseline | [record] | [record] | [record] | [record] | [record] | [record] | [record] |
| Increased load | [record] | [record] | [record] | [record] | [record] | [record] | [record] |
| After scale | [record] | [record] | [record] | [record] | [record] | [record] | [record] |

## 7. Monitoring

Prometheus scrapes NoteFlow `/metrics`, kube-state-metrics, and kubelet/cAdvisor. Grafana provisions a Prometheus datasource and a dashboard with API request throughput, average response time, API pod CPU and memory, ready API replicas, and container restarts. For local Docker Compose, open `http://localhost:9090` and `http://localhost:3001`; Kubernetes uses the NodePorts above. Kubernetes CPU/memory charts require cAdvisor permissions; replica/restart charts require kube-state-metrics. Review Prometheus Targets and record scrape errors if any.

## 8. Results, screenshots, and analysis

Attach actual screenshots for: successful Jenkins stages and test reports; DockerHub image tags; Kubernetes resources and bound PVC; HPA before/during load; replacement pod after deletion; successful rolling update; Prometheus targets; and Grafana dashboard during baseline and increased load.

**Observed results:** [record actual findings]

**Problems and corrections:** [record issue, diagnosis, fix, and measured impact]

**Limitations:** A single-node Minikube deployment demonstrates orchestration and pod recovery, not production-grade node/zone resilience. SQLite from the source archive is replaced with PostgreSQL for persistent container storage. Actual performance values depend on the host, cluster, workload, and API key and must be measured locally.

## 9. Cleanup

After saving screenshots and result data, run `./scripts/cleanup.ps1` and type `DELETE` when prompted. It deletes namespace `noteflow` (including the database PVC and monitoring resources), stops Compose containers, and removes local app images. The cleanup is deliberately separate from normal pipeline post-actions so Jenkins does not delete the deployment needed for verification.

## 10. Submission references

- GitHub repository: https://github.com/hadiatufail1517/noteflow-devops-lab
- DockerHub API image: `docker.io/<your-user>/noteflow-api:<build-tag>`
- DockerHub web image: `docker.io/<your-user>/noteflow-web:<build-tag>`
- Screenshots and measured outputs: [attach from your run]
