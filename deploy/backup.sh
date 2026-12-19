#!/bin/sh
# Gece yedeği: veritabanı + yüklenen görseller. 7 günlük, 4 haftalık saklanır.
# cron:  0 3 * * *  cd /opt/mestar && sh deploy/backup.sh
set -eu
umask 077
dir=${BACKUP_DIR:-backups}
stamp=$(date +%Y-%m-%d)
compose="docker compose -f docker-compose.prod.yml"
mkdir -p "$dir/gunluk" "$dir/haftalik"
$compose exec -T db pg_dump -U postgres -Fc mestar > "$dir/gunluk/db-$stamp.dump.tmp"
mv "$dir/gunluk/db-$stamp.dump.tmp" "$dir/gunluk/db-$stamp.dump"
$compose exec -T api tar -C /data -czf - uploads > "$dir/gunluk/uploads-$stamp.tar.gz"
[ "$(date +%u)" = 7 ] && cp "$dir/gunluk/db-$stamp.dump" "$dir/gunluk/uploads-$stamp.tar.gz" "$dir/haftalik/"
find "$dir/gunluk" -type f -mtime +7 -delete
find "$dir/haftalik" -type f -mtime +28 -delete
echo "Yedek alındı: $dir/gunluk ($stamp)"
