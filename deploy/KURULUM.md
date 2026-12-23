# Sunucuya kurulum (Oracle Cloud, Ubuntu)

1. VCN ve iptables'ta yalnız 22, 80, 443 açık olsun. SSH yalnız anahtarla; `fail2ban` ve `unattended-upgrades` kurun.
2. Docker ve Compose kurun; projeyi `/opt/mestar` altına alın.
3. Alan adının DNS A kaydını sunucu IP'sine yönlendirin.
4. `.env.example` dosyasını `.env` yapın: tüm sırları **yeni ve rastgele** üretin, `DOMAIN=alanadiniz.com` ekleyin.
   `SITE_PHONE`, `SITE_TEL` (+90 ile), `SITE_WHATSAPP` (905... biçimi) ve `SITE_EMAIL` alanlarını doldurun; boş kalırsa sitede `xxxxxxx` görünür.
   `ADMIN_USERNAME` için tahmin edilmesi zor bir ad seçin (`admin` olmasın; herkes bu adı deneyip hesabı kilitleyebilir).
5. `docker compose -f docker-compose.prod.yml up -d --build`
6. Panele girip yeni parola belirleyin, kurtarma kodunu saklayın.
7. `deploy/backup.sh` için cron ekleyin; yedekleri başka bir yere de kopyalayın (ör. Object Storage) ve `restore.sh` ile bir kez deneyin.
8. İlk girişten sonra `.env` içindeki `ADMIN_PASSWORD` değerini silin; `.env` dosyasını `chmod 600 .env` ile yalnız kendinize okunur yapın.
9. UptimeRobot gibi bir izlemeyi `https://alanadiniz.com/api/health` adresine bağlayın.
