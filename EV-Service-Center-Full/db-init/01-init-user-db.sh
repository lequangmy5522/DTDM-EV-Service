#!/bin/bash
# Script init cho db-user (Postgres).
# Chỉ chạy tự động khi volume user_data RỖNG (lần đầu tạo / sau khi down -v).
# Tạo database ev_db nếu chưa tồn tại.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_USER" <<-EOSQL
    SELECT 'CREATE DATABASE ev_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'ev_db')\gexec
EOSQL
echo "✅ [init] Đã đảm bảo database 'ev_db' tồn tại."