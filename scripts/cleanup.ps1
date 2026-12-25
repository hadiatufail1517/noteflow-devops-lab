$ErrorActionPreference = 'Stop'
$response = Read-Host 'Cleanup deletes the noteflow namespace, database PVC, and cluster monitoring. Type DELETE to continue'
if ($response -cne 'DELETE') { throw 'Cleanup cancelled.' }
kubectl delete namespace noteflow --wait=true
docker compose down --remove-orphans --volumes --rmi local
$appImages = docker image ls --format '{{.Repository}}:{{.Tag}}' | Where-Object { $_ -match '(^|/)noteflow-(api|notifications|web):' }
foreach ($image in $appImages) {
  docker image rm $image 2>$null
}
