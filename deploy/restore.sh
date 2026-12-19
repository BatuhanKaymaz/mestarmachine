#!/bin/sh
# Kullanım: sh deploy/restore.sh backups/gunluk/db-TARIH.dump backups/gunluk/uploads-TARIH.tar.gz
set -eu
compose="docker compose -f docker-compose.prod.yml"
$compose stop web api
$compose exec -T db pg_restore -U postgres -d mestar --clean --if-exists --exit-on-error < "$1"
$compose start api web
$compose exec -T api tar -C /data -xzf - < "$2"
echo "Geri yüklendi."
