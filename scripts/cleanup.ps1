$ErrorActionPreference = 'Stop'
$response = Read-Host 'Cleanup deletes the noteflow namespace, database PVC, and cluster monitoring. Type DELETE to continue'
if ($response -cne 'DELETE') { throw 'Cleanup cancelled.' }
Write-Host 'Waiting 5 minutes so the application and monitoring can be verified and screenshots saved.'
Start-Sleep -Seconds 300
kubectl delete namespace noteflow --wait=true
kubectl delete pv noteflow-postgres-data --ignore-not-found
docker compose down --remove-orphans --volumes --rmi local
$appImages = docker image ls --format '{{.Repository}}:{{.Tag}}' | Where-Object { $_ -match '(^|/)noteflow-(api|notifications|web):' }
foreach ($image in $appImages) {
  docker image rm $image 2>$null
}
