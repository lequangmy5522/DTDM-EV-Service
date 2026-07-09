# 🚗 EV Service Center - Hướng dẫn chạy Local (Docker)

Hướng dẫn chi tiết để chạy toàn bộ hệ thống **EV Service Center** trên máy cá nhân của bạn bằng Docker.

## 📋 Yêu cầu hệ thống

- **Hệ điều hành:** Windows 10/11, macOS, hoặc Linux
- **Docker Desktop** (bao gồm Docker Compose)
  - Windows: [Tải Docker Desktop](https://www.docker.com/products/docker-desktop/)
  - Đảm bảo Docker đang chạy (biểu tượng Docker ở khay hệ thống)
- **Khoảng trống ổ cứng:** ~5-10GB (images + volumes)
- **RAM:** Tối thiểu 8GB (khuyến nghị 16GB)

## 🚀 Cách chạy

### Cách 1: Dùng Script tự động (Windows PowerShell)

Mở **PowerShell** với quyền Admin và chạy:

```powershell
cd EV-Service-Center-Full
.\start.ps1
```

### Cách 2: Chạy thủ công (Mọi hệ điều hành)

```bash
cd EV-Service-Center-Full

# Tạo file .env (nếu chưa có)
# File .env đã được cấu hình sẵn để chạy local

# Build và chạy tất cả services
docker compose up --build -d

# Kiểm tra logs (optional)
docker compose logs -f
```

## 🌐 Truy cập ứng dụng

| Trang | URL |
|-------|-----|
| **Trang chủ (User)** | http://localhost |
| **Admin Panel** | http://localhost/admin.html |
| **Technician Panel** | http://localhost/technician.html |

### Tài khoản mẫu

- **Admin:** Đăng nhập tại `/admin.html` bằng tài khoản admin
- **Technician:** Đăng nhập tại `/technician.html` bằng tài khoản technician
- **User:** Đăng ký hoặc đăng nhập tại trang chủ

> **Lưu ý:** Bạn cần tạo tài khoản qua trang đăng ký, hoặc sử dụng API để seed dữ liệu admin/technician.

## 📡 Các Services & Ports

### API Gateway
| Service | Internal Port | External Port |
|---------|--------------|---------------|
| Nginx API Gateway | 80 | **80** |

### Microservices
| Service | Port |
|---------|------|
| User Service | 5000 |
| Inventory Service | 8000 |
| Booking Service | 8001 |
| Finance Service | 8002 |
| Maintenance Service | 8003 |
| Payment Service | 8004 |
| Notification Service | 8005 |
| Report Service | 8006 |
| Chat Service | 8007 |
| Staff Service | 8008 |

### Databases (PostgreSQL)
| Database | Container Port | Host Port |
|----------|---------------|-----------|
| User DB | 5432 | **5433** |
| Inventory DB | 5432 | **5434** |
| Booking DB | 5432 | **5435** |
| Finance DB | 5432 | **5436** |
| Maintenance DB | 5432 | **5437** |
| Payment DB | 5432 | **5438** |
| Notification DB | 5432 | **5439** |
| Chat DB | 5432 | **5440** |
| Staff DB | 5432 | **5441** |

### Cache
| Service | Port |
|---------|------|
| Redis | 6379 |

## 🛠️ Các lệnh hữu ích

```bash
# Xem logs tất cả services
docker compose logs -f

# Xem logs của một service cụ thể
docker compose logs -f user-service

# Dừng tất cả services
docker compose down

# Dừng và xóa volumes (xóa toàn bộ dữ liệu DB)
docker compose down -v

# Khởi động lại services
docker compose restart

# Build lại images
docker compose build

# Build và chạy lại
docker compose up --build -d

# Kiểm tra trạng thái containers
docker compose ps
```

## 🔧 Cấu hình

### File `.env`

```env
# Database
POSTGRES_USER=ev_user
POSTGRES_PASSWORD=ev_pass
POSTGRES_DB=ev_db

# JWT
JWT_SECRET_KEY=supersecretkey_for_ev_system

# Internal Service Token
INTERNAL_SERVICE_TOKEN=VERY_STRONG_SECRET_KEY_FOR_INTERNAL_API_12345

# Email (SMTP) - Dùng để gửi OTP
SENDER_EMAIL=kyu764904@gmail.com
APP_PASSWORD=gvwoqbgprljtlrhx

# Redis
REDIS_HOST=redis_cache
REDIS_URL=redis://redis_cache:6379

# Payment
MOMO_QR_CODE_URL=https://test-payment.momo.vn/payment/QR

# Flask
FLASK_ENV=development
ALLOWED_ORIGINS=http://localhost,http://localhost:80,http://localhost:3000
```

> **⚠️ Lưu ý quan trọng:** Các thông tin trong `.env` là mặc định cho local development. Trong môi trường production, bạn cần thay đổi:
> - `POSTGRES_PASSWORD` -> mật khẩu mạnh
> - `JWT_SECRET_KEY` -> key bí mật ngẫu nhiên
> - `INTERNAL_SERVICE_TOKEN` -> token ngẫu nhiên
> - `APP_PASSWORD` -> app password email thật

## 📁 Cấu trúc thư mục

```
EV-Service-Center-Full/
├── api-gateway/          # Nginx reverse proxy
│   └── nginx.conf        # Cấu hình Nginx
├── frontend/             # Frontend HTML/JS
│   ├── index.html        # Trang chủ user
│   ├── admin.html        # Trang admin
│   ├── technician.html   # Trang kỹ thuật viên
│   ├── scripts.js        # JS cho user
│   ├── admin_scripts.js  # JS cho admin
│   └── technician_scripts.js # JS cho technician
├── services/             # Microservices
│   ├── user-service/
│   ├── inventory-service/
│   ├── booking-service/
│   ├── finance-service/
│   ├── maintenance-service/
│   ├── payment-service/
│   ├── notification-service/
│   ├── report-service/
│   ├── chat-service/
│   ├── staff-service/
│   └── common/           # Shared utilities
├── .env                  # Environment variables
├── docker-compose.yml    # Docker Compose config
├── start.ps1             # Startup script (Windows)
└── README_local.md       # This file
```

## 🐳 Lưu ý về Docker

### Lần đầu chạy
- Lần đầu chạy sẽ mất nhiều thời gian vì phải download images và build
- Nếu gặp lỗi network timeout, thử chạy lại lệnh `docker compose up --build -d`

### Xung đột port
Nếu có service khác đang dùng port 80, bạn có thể:
1. Dừng service đó (ví dụ: IIS, Apache, XAMPP)
2. Hoặc sửa port mapping trong `docker-compose.yml`:
   ```yaml
   ports:
     - "8080:80"  # Thay vì "80:80"
   ```
   Sau đó truy cập qua http://localhost:8080

### Docker Desktop trên Windows
- Đảm bảo Docker Desktop đang chạy (kiểm tra icon ở khay hệ thống)
- Nếu gặp lỗi WSL2, cài đặt WSL2 theo hướng dẫn của Microsoft

## ❌ Xử lý sự cố

### Lỗi "port is already allocated"
```bash
# Tìm process đang dùng port 80
netstat -ano | findstr :80

# Hoặc dừng container khác
docker compose down
```

### Lỗi "Cannot connect to the Docker daemon"
- Khởi động lại Docker Desktop
- Chạy lại terminal với quyền Admin

### Lỗi database connection
```bash
# Kiểm tra containers đã chạy chưa
docker compose ps

# Xem logs database
docker compose logs db-user

# Khởi động lại
docker compose restart db-user
```

### Dọn dẹp để chạy lại từ đầu
```bash
# Xóa containers, networks, volumes
docker compose down -v

# Xóa images
docker compose down --rmi all

# Chạy lại từ đầu
docker compose up --build -d
```

## 📞 Liên hệ

Nếu gặp vấn đề, vui lòng kiểm tra logs:
```bash
docker compose logs -f
```

Và tạo issue trên repository GitHub.