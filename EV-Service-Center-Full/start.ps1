# =============================================================================
# EV Service Center - Local Startup Script (Windows PowerShell)
# =============================================================================
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  EV Service Center - Local Development" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# 1. Check prerequisites
Write-Host "[1/5] Checking prerequisites..." -ForegroundColor Yellow

# Check Docker
$dockerCheck = docker --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Docker is not installed or not running!" -ForegroundColor Red
    exit 1
}
Write-Host "  ✔ Docker: $dockerCheck" -ForegroundColor Green

# Check docker-compose
$composeCheck = docker compose version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: docker-compose is not installed!" -ForegroundColor Red
    exit 1
}
Write-Host "  ✔ Docker Compose: $composeCheck" -ForegroundColor Green

# 2. Create .env if missing
Write-Host "[2/5] Verifying .env file..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    Write-Host "  ⚠ .env not found. Creating from template..." -ForegroundColor Yellow
    @"
# ===================== DATABASE CREDENTIALS =====================
POSTGRES_USER=ev_user
POSTGRES_PASSWORD=ev_pass
POSTGRES_DB=ev_db

# ===================== JWT =====================
JWT_SECRET_KEY=supersecretkey_for_ev_system

# ===================== INTERNAL SERVICE TOKEN =====================
INTERNAL_SERVICE_TOKEN=VERY_STRONG_SECRET_KEY_FOR_INTERNAL_API_12345

# ===================== EMAIL (SMTP) =====================
SENDER_EMAIL=kyu764904@gmail.com
APP_PASSWORD=gvwoqbgprljtlrhx

# ===================== REDIS =====================
REDIS_HOST=redis_cache
REDIS_URL=redis://redis_cache:6379

# ===================== PAYMENT =====================
MOMO_QR_CODE_URL=https://test-payment.momo.vn/payment/QR

# ===================== FLASK ENV =====================
FLASK_ENV=development
ALLOWED_ORIGINS=http://localhost,http://localhost:80,http://localhost:3000
"@ | Out-File -FilePath ".env" -Encoding UTF8
    Write-Host "  ✔ .env created" -ForegroundColor Green
} else {
    Write-Host "  ✔ .env exists" -ForegroundColor Green
}

# 3. Clean up old containers (optional)
Write-Host "[3/5] Stopping old containers (if any)..." -ForegroundColor Yellow
$oldContainers = docker ps -q --filter "name=ev_network" 2>$null
docker compose down 2>$null | Out-Null
Write-Host "  ✔ Old containers stopped" -ForegroundColor Green

# 4. Build and start services
Write-Host "[4/5] Building and starting services..." -ForegroundColor Yellow
Write-Host "  This may take several minutes on first run..." -ForegroundColor Gray
docker compose up --build -d

if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Failed to start services!" -ForegroundColor Red
    Write-Host "Check docker compose logs for details:" -ForegroundColor Red
    Write-Host "  docker compose logs -f" -ForegroundColor Yellow
    exit 1
}
Write-Host "  ✔ Services started" -ForegroundColor Green

# 5. Wait for health checks and show status
Write-Host "[5/5] Waiting for services to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  EV Service Center is RUNNING!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Frontend:        http://localhost" -ForegroundColor White
Write-Host "  Admin Panel:     http://localhost/admin.html" -ForegroundColor White
Write-Host "  Technician:      http://localhost/technician.html" -ForegroundColor White
Write-Host ""
Write-Host "  API Gateway:     http://localhost (port 80)" -ForegroundColor White
Write-Host "  User Service:    http://localhost:5000" -ForegroundColor White
Write-Host "  Chat Service:    http://localhost:8007" -ForegroundColor White
Write-Host "  Staff Service:   http://localhost:8008" -ForegroundColor White
Write-Host ""
Write-Host "  PostgreSQL ports:" -ForegroundColor White
Write-Host "    - User DB:        5433" -ForegroundColor White
Write-Host "    - Inventory DB:   5434" -ForegroundColor White
Write-Host "    - Booking DB:     5435" -ForegroundColor White
Write-Host "    - Finance DB:     5436" -ForegroundColor White
Write-Host "    - Maintenance DB: 5437" -ForegroundColor White
Write-Host "    - Payment DB:     5438" -ForegroundColor White
Write-Host "    - Notification DB:5439" -ForegroundColor White
Write-Host "    - Chat DB:        5440" -ForegroundColor White
Write-Host "    - Staff DB:       5441" -ForegroundColor White
Write-Host ""
Write-Host "  Redis:           localhost:6379" -ForegroundColor White
Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Useful commands:" -ForegroundColor Yellow
Write-Host "  - View logs:     docker compose logs -f" -ForegroundColor Gray
Write-Host "  - Stop:         docker compose down" -ForegroundColor Gray
Write-Host "  - Restart:      docker compose restart" -ForegroundColor Gray
Write-Host "  - Rebuild:      docker compose up --build -d" -ForegroundColor Gray
Write-Host "============================================" -ForegroundColor Cyan