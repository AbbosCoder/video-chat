#!/bin/bash

# Gaplashamiz - Ubuntu Server Deploy Script
# Domain: gaplashamiz.abbostech.uz

set -e  # Xatolikda to'xtash

DOMAIN="gaplashamiz.abbostech.uz"
EMAIL="your-email@example.com"  # SSL uchun email

echo "=================================================="
echo "🚀 Gaplashamiz Deploy Script"
echo "🌐 Domain: $DOMAIN"
echo "=================================================="

# Ranglar
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Root ekanligini tekshirish
if [ "$EUID" -eq 0 ]; then 
    echo -e "${YELLOW}⚠️  Root sifatida ishlatyapsiz. Regular user yaratish tavsiya etiladi.${NC}"
fi

# # 1. Sistema yangilash
# echo -e "\n${BLUE}📦 Step 1: Sistema yangilanmoqda...${NC}"
# apt update && apt upgrade -y

# # 2. Kerakli paketlarni o'rnatish
# echo -e "\n${BLUE}📦 Step 2: Kerakli paketlar o'rnatilmoqda...${NC}"
# apt install -y curl git ufw nginx certbot python3-certbot-nginx

# # 3. Docker o'rnatish
# echo -e "\n${BLUE}🐳 Step 3: Docker o'rnatilmoqda...${NC}"
# if ! command -v docker &> /dev/null; then
#     curl -fsSL https://get.docker.com -o get-docker.sh
#     sh get-docker.sh
#     usermod -aG docker $USER
#     echo -e "${GREEN}✅ Docker o'rnatildi${NC}"
# else
#     echo -e "${GREEN}✅ Docker allaqachon o'rnatilgan${NC}"
# fi

# # 4. Docker Compose o'rnatish
# echo -e "\n${BLUE}🐳 Step 4: Docker Compose o'rnatilmoqda...${NC}"
# if ! command -v docker-compose &> /dev/null; then
#     curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
#     chmod +x /usr/local/bin/docker-compose
#     echo -e "${GREEN}✅ Docker Compose o'rnatildi${NC}"
# else
#     echo -e "${GREEN}✅ Docker Compose allaqachon o'rnatilgan${NC}"
# fi

# # 5. Firewall sozlash
# echo -e "\n${BLUE}🔥 Step 5: Firewall sozlanmoqda...${NC}"
# ufw --force enable
# ufw allow 22/tcp    # SSH
# ufw allow 80/tcp    # HTTP
# ufw allow 443/tcp   # HTTPS
# ufw allow 8000/tcp  # Backend (internal)
# ufw status
# echo -e "${GREEN}✅ Firewall sozlandi${NC}"

# # 6. Loyihani clone qilish (agar GitHub'da bo'lsa)
# echo -e "\n${BLUE}📥 Step 6: Loyihani yuklab olish...${NC}"
# cd /opt
# if [ ! -d "video-chat" ]; then
#     # Agar GitHub'da bo'lsa:
#     # git clone https://github.com/yourusername/video-chat.git
    
#     # Agar yo'q bo'lsa, qo'lda yarating:
#     mkdir -p video-chat
#     echo -e "${YELLOW}⚠️  Loyiha fayllarini /opt/video-chat ga ko'chiring${NC}"
# else
#     echo -e "${GREEN}✅ Loyiha allaqachon mavjud${NC}"
# fi

# cd /opt/video-chat

# # 7. Environment faylini yaratish
# echo -e "\n${BLUE}⚙️  Step 7: Environment sozlanmoqda...${NC}"
# cat > .env << EOF
# DOMAIN=$DOMAIN
# BACKEND_PORT=8000
# FRONTEND_PORT=3000
# NODE_ENV=production
# EOF
# echo -e "${GREEN}✅ Environment fayl yaratildi${NC}"

# # 8. Docker Compose faylini production uchun sozlash
# echo -e "\n${BLUE}🐳 Step 8: Docker Compose sozlanmoqda...${NC}"

# 9. Nginx konfiguratsiya
# echo -e "\n${BLUE}🌐 Step 9: Nginx sozlanmoqda...${NC}"
# cat > /etc/nginx/sites-available/gaplashamiz << 'EOF'
# server {
#     listen 80;
#     server_name gaplashamiz.abbostech.uz;
    
#     # Let's Encrypt validation
#     location /.well-known/acme-challenge/ {
#         root /var/www/html;
#     }
    
#     location / {
#         return 301 https://$server_name$request_uri;
#     }
# }

# server {
#     listen 443 ssl http2;
#     server_name gaplashamiz.abbostech.uz;
    
#     # SSL - Certbot bu yerga avtomatik qo'shadi
#     # ssl_certificate va ssl_certificate_key
    
#     client_max_body_size 100M;
    
#     # Frontend
#     location / {
#         proxy_pass http://localhost:3000;
#         proxy_http_version 1.1;
#         proxy_set_header Upgrade $http_upgrade;
#         proxy_set_header Connection 'upgrade';
#         proxy_set_header Host $host;
#         proxy_set_header X-Real-IP $remote_addr;
#         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#         proxy_set_header X-Forwarded-Proto $scheme;
#         proxy_cache_bypass $http_upgrade;
#     }
    
#     # WebSocket
#     location /ws/ {
#         proxy_pass http://localhost:8000/ws/;
#         proxy_http_version 1.1;
#         proxy_set_header Upgrade $http_upgrade;
#         proxy_set_header Connection "Upgrade";
#         proxy_set_header Host $host;
#         proxy_set_header X-Real-IP $remote_addr;
#         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#         proxy_read_timeout 86400;
#     }
    
#     # API
#     location /api/ {
#         proxy_pass http://localhost:8000/;
#         proxy_set_header Host $host;
#         proxy_set_header X-Real-IP $remote_addr;
#         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#     }
# }
# EOF

# # Nginx konfigni aktivlashtirish
# ln -sf /etc/nginx/sites-available/gaplashamiz /etc/nginx/sites-enabled/
# rm -f /etc/nginx/sites-enabled/default
# nginx -t
# systemctl restart nginx
# echo -e "${GREEN}✅ Nginx sozlandi${NC}"

# # 10. SSL sertifikat olish
# echo -e "\n${BLUE}🔒 Step 10: SSL sertifikat olinmoqda...${NC}"
# echo -e "${YELLOW}📧 SSL uchun email kiriting:${NC}"
# read -p "Email: " EMAIL

# certbot --nginx -d $DOMAIN --non-interactive --agree-tos -m $EMAIL || {
#     echo -e "${RED}❌ SSL xatolik. Domain DNS sozlamalarini tekshiring!${NC}"
#     echo -e "${YELLOW}DNS A record $DOMAIN -> Server IP${NC}"
#     exit 1
# }
# echo -e "${GREEN}✅ SSL sertifikat olindi${NC}"

# 11. Docker konteynerlarni ishga tushirish
echo -e "\n${BLUE}🚀 Step 11: Docker konteynerlar ishga tushirilmoqda...${NC}"
cd /opt/video-chat
docker-compose down
docker-compose build --no-cache
docker-compose up -d

# 12. Avtomatik restart sozlash
echo -e "\n${BLUE}🔄 Step 12: Avtomatik restart sozlanmoqda...${NC}"
cat > /etc/systemd/system/gaplashamiz.service << EOF
[Unit]
Description=Gaplashamiz Video Chat
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/video-chat
ExecStart=/usr/local/bin/docker-compose up -d
ExecStop=/usr/local/bin/docker-compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable gaplashamiz
echo -e "${GREEN}✅ Avtomatik restart sozlandi${NC}"

# 13. Status tekshirish
echo -e "\n${BLUE}📊 Step 13: Status tekshirilmoqda...${NC}"
sleep 5
docker-compose ps

# 14. Yakuniy xabar
echo -e "\n=================================================="
echo -e "${GREEN}✅ Deploy muvaffaqiyatli yakunlandi!${NC}"
echo -e "=================================================="
echo -e "🌐 Sayt: ${GREEN}https://$DOMAIN${NC}"
echo -e "📊 Backend: http://localhost:8000"
echo -e "📱 Frontend: http://localhost:3000"
echo ""
echo -e "${YELLOW}📝 Foydali komandalar:${NC}"
echo -e "  Loglarni ko'rish:      ${BLUE}docker-compose logs -f${NC}"
echo -e "  Restart qilish:        ${BLUE}docker-compose restart${NC}"
echo -e "  To'xtatish:            ${BLUE}docker-compose down${NC}"
echo -e "  Qayta ishga tushirish: ${BLUE}docker-compose up -d${NC}"
echo -e "  Status:                ${BLUE}docker-compose ps${NC}"
echo ""
echo -e "${YELLOW}🔒 SSL avtomatik yangilanadi (certbot)${NC}"
echo -e "=================================================="