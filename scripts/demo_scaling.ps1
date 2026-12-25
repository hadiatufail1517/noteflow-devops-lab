$ErrorActionPreference = 'Stop'
kubectl -n noteflow get hpa noteflow-api -w
