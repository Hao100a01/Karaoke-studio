$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$nativePath = Join-Path $projectRoot 'android'
$generatedPath = Join-Path $projectRoot '.platform-bootstrap'
if (Test-Path -LiteralPath $nativePath) {
    throw 'Thư mục android đã tồn tại. Không ghi đè cấu hình native.'
}
if (Test-Path -LiteralPath $generatedPath) {
    throw 'Thư mục .platform-bootstrap đã tồn tại. Kiểm tra dữ liệu trước khi chạy lại.'
}
Get-Command flutter -ErrorAction Stop | Out-Null
& flutter create --no-pub --platforms android --org studio.atfuta --project-name atfuta_remote $generatedPath
if ($LASTEXITCODE -ne 0) { throw 'flutter create thất bại.' }
Copy-Item -LiteralPath (Join-Path $generatedPath 'android') -Destination $nativePath -Recurse
Copy-Item -LiteralPath (Join-Path $projectRoot 'platform/AndroidManifest.xml') -Destination (Join-Path $nativePath 'app/src/main/AndroidManifest.xml') -Force
Copy-Item -LiteralPath (Join-Path $projectRoot 'platform/MainActivity.kt') -Destination (Join-Path $nativePath 'app/src/main/kotlin/studio/atfuta/atfuta_remote/MainActivity.kt') -Force
Write-Output 'Đã tạo Android host bằng template Flutter đang cài. Tiếp tục: flutter pub get; flutter analyze; flutter test; flutter build apk --debug'
