#!/bin/bash
# Script chạy TRÊN SERVER CLOUD, trong thư mục EV-Service-Center-Full
# Mục đích: sửa lỗi user-service exit (3) do thiếu database "ev_db"
set -e
cd "$(dirname "$0")"

echo "==> Danh sach database hien co trong user_db:"
docker compose exec -T db-user psql -U ev_user -c "\l" || true

echo "==> Tao database 'ev_db' neu chua ton tai:"
docker compose exec -T db-user psql -U ev_user -tc "SELECT 1 FROM pg_database WHERE datname='ev_db'" | grep -q 1 || \
docker compose exec -T db-user psql -U ev_user -c "CREATE DATABASE ev_db;"

echo "==> Khoi dong lai user-service:"
docker compose restart user-service

echo "==> Cho user-service 5s de boot..."
sleep 5

echo "==> Trang thai user-service:"
docker compose ps user-service

echo "==> Log user-service (tail 20):"
docker compose logs --tail=20 user-service