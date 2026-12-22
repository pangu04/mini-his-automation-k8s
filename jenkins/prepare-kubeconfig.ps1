# Tạo bản sao kubeconfig riêng cho Jenkins container trên Docker Desktop Windows
# Vì bên trong container, "127.0.0.1:6443" là chính container Jenkins chứ không phải host Windows!

$SourceConfig = Join-Path $env:USERPROFILE ".kube\config"
$TargetConfig = Join-Path $PSScriptRoot "kubeconfig.jenkins"

if (-not (Test-Path $SourceConfig)) {
    Write-Error "Không tìm thấy $SourceConfig. Hãy bật Kubernetes trong Docker Desktop Settings trước!"
    exit 1
}

$Content = Get-Content $SourceConfig -Raw
$Updated = $Content `
    -replace "https://127\.0\.0\.1:(\d+)", 'https://host.docker.internal:$1' `
    -replace "https://localhost:(\d+)", 'https://host.docker.internal:$1'

# Bỏ qua kiểm tra hostname SAN vì chứng chỉ Docker Desktop chỉ cấp cho kubernetes.docker.internal/127.0.0.1
if ($Updated -notmatch "insecure-skip-tls-verify") {
    $Updated = $Updated -replace "certificate-authority-data:.*", "insecure-skip-tls-verify: true"
}

[System.IO.File]::WriteAllText($TargetConfig, $Updated, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Đã tạo $TargetConfig thành công (đã gitignore)." -ForegroundColor Green
Write-Host "Bước tiếp theo: docker compose -f jenkins/docker-compose.yml up -d --build"
