param([string]$ImagePrefix = "docker.io/hadiatufail1517/noteflow")
$ErrorActionPreference = 'Stop'
kubectl apply -f k8s/namespace.yaml
kubectl -n noteflow create secret generic noteflow-secrets --from-literal=AUTH_SECRET=(Read-Host 'Enter a long random JWT signing secret') --from-literal=LLM_API_KEY=(Read-Host 'Enter Gemini API key (or press Enter)') --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f k8s/
kubectl -n noteflow set image deployment/noteflow-api "api=$ImagePrefix-api:latest" deployment/noteflow-notifications "notifications=$ImagePrefix-notifications:latest" deployment/noteflow-web "web=$ImagePrefix-web:latest"
kubectl apply -f monitoring/k8s/
kubectl -n noteflow rollout status deployment/postgres --timeout=180s
kubectl -n noteflow rollout status deployment/noteflow-api --timeout=180s
kubectl -n noteflow rollout status deployment/noteflow-web --timeout=180s
kubectl -n noteflow rollout status deployment/prometheus --timeout=120s
kubectl -n noteflow rollout status deployment/grafana --timeout=120s
Write-Host 'Application: http://localhost:30080 | Prometheus: http://localhost:30090 | Grafana: http://localhost:30300 (admin / change-this-password)'
