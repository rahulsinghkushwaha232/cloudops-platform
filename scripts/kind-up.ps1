param(
    [string]$ClusterName = "cloudops-local"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command kind -ErrorAction SilentlyContinue)) {
    throw "kind is required. Install kind and Docker Desktop, then retry."
}
if (-not (Get-Command kubectl -ErrorAction SilentlyContinue)) {
    throw "kubectl is required. Install kubectl, then retry."
}

$clusters = kind get clusters
if ($clusters -notcontains $ClusterName) {
    kind create cluster --name $ClusterName --wait 120s
    if ($LASTEXITCODE -ne 0) { throw "Could not create the local kind cluster." }
}

docker build -t cloudops-local-app:latest .
if ($LASTEXITCODE -ne 0) { throw "Application image build failed." }
kind load docker-image cloudops-local-app:latest --name $ClusterName
if ($LASTEXITCODE -ne 0) { throw "Could not load the application image into kind." }

kubectl apply -f k8s/namespace.yaml
if ($LASTEXITCODE -ne 0) { throw "Namespace apply failed." }
kubectl apply -f k8s/configmap.yaml -f k8s/secret.example.yaml -f k8s/deployment.yaml -f k8s/service.yaml -f k8s/hpa.yaml -f k8s/network-policy.yaml
if ($LASTEXITCODE -ne 0) { throw "Workload apply failed." }
kubectl -n cloudops rollout status deployment/cloudops-service --timeout=180s
if ($LASTEXITCODE -ne 0) { throw "Service pods did not become ready." }
kubectl -n cloudops get deployments,pods,services,hpa

Write-Host "Local service is available with: kubectl -n cloudops port-forward service/cloudops-service 3000:3000"
