$ErrorActionPreference = 'Stop'
Write-Host 'Before failure:'
kubectl -n noteflow get pods -l app=noteflow-api
$pod = kubectl -n noteflow get pods -l app=noteflow-api -o jsonpath='{.items[0].metadata.name}'
kubectl -n noteflow delete pod $pod
Start-Sleep -Seconds 5
Write-Host 'Replacement pod and rollout status:'
kubectl -n noteflow get pods -l app=noteflow-api -w
