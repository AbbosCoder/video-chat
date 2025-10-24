# 🎥 Gaplashamiz - Video Chat Ilovasi

Random foydalanuvchilar bilan video chat qilish uchun Omegle o'xshash ilova.

## 🚀 Xususiyatlar

- ✅ WebRTC orqali P2P video va audio chat
- 🔄 Random foydalanuvchi bilan bog'lanish
- ⏭️ Suhbatdoshni almashtirish (Skip)
- 🎤 Mikrofon va kamerani boshqarish
- 📱 Responsive dizayn
- 🐳 Docker bilan deploy

## 📋 Talablar

- Docker va Docker Compose
- Port 8000 (Backend) va 3000 (Frontend) bo'sh bo'lishi kerak

## 🛠️ O'rnatish

### 1. Loyihani klonlash

```bash
git clone <repository-url>
cd video-chat
```

### 2. Loyiha strukturasini yaratish

```
video-chat/
├── backend/
│   └── main.py
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── Dockerfile
├── Dockerfile.frontend
├── docker-compose.yml
├── nginx.conf
├── requirements.txt
└── README.md
```

### 3. PostCSS konfiguratsiyasi

`frontend/postcss.config.js` faylini yarating:

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

## 🚀 Ishga tushirish

### Development rejimida (Docker siz)

**Backend:**
```bash
cd backend
pip install -r ../requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Brauzerda: `http://localhost:3000`

### Production rejimida (Docker bilan)

```bash
# Barcha konteynerlarni build qilish va ishga tushirish
docker-compose up --build

# Yoki background rejimida
docker-compose up -d --build
```

Ilova `http://localhost:3000` da ochiladi.

## 🎮 Foydalanish

1. **Ismni kiriting** - Saytga kirganda ismingizni kiriting
2. **Ruxsat bering** - Kamera va mikrofonga ruxsat bering
3. **Sherik topiladi** - Avtomatik ravishda random foydalanuvchi bilan bog'lanasiz
4. **Gaplashing** - Video va audio chat qiling
5. **Boshqarish:**
   - 📹 Video tugmasi - Kamerani yoqish/o'chirish
   - 🎤 Mikrofon tugmasi - Mikrofonni yoqish/o'chirish
   - ⏭️ Skip tugmasi - Keyingi foydalanuvchiga o'tish
   - 📞 Stop tugmasi - Suhbatni to'xtatish

## 🔧 Konfiguratsiya

### Backend portini o'zgartirish

`docker-compose.yml` da:
```yaml
backend:
  ports:
    - "8000:8000"  # 8000 ni kerakli portga o'zgartiring
```

### Frontend portini o'zgartirish

`docker-compose.yml` da:
```yaml
frontend:
  ports:
    - "3000:80"  # 3000 ni kerakli portga o'zgartiring
```

## 🐳 Docker Komandalar

```bash
# Konteynerlarni ishga tushirish
docker-compose up

# Background rejimida
docker-compose up -d

# Loglarni ko'rish
docker-compose logs -f

# Konteynerlarni to'xtatish
docker-compose down

# Volumelar bilan birga o'chirish
docker-compose down -v

# Rebuild qilish
docker-compose up --build
```

## 🌐 Production Deploy

### VPS/Server deploy qilish uchun:

1. **Server sozlamalari:**
```bash
# Docker o'rnatish (Ubuntu)
sudo apt update
sudo apt install docker.io docker-compose -y
sudo systemctl start docker
sudo systemctl enable docker
```

2. **Loyihani serverga yuklash:**
```bash
scp -r ./video-chat user@your-server:/home/user/
```

3. **HTTPS uchun Nginx + Certbot:**
```bash
# Nginx o'rnatish
sudo apt install nginx certbot python3-certbot-nginx

# SSL sertifikat olish
sudo certbot --nginx -d yourdomain.com
```

4. **Nginx konfiguratsiya** (`/etc/nginx/sites-available/video-chat`):
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl;
    server_name yourdomain.com;
    
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    
    location /ws/ {
        proxy_pass http://localhost:8000/ws/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

5. **Avtomatik restart uchun systemd:**

`/etc/systemd/system/video-chat.service`:
```ini
[Unit]
Description=Video Chat Application
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/home/user/video-chat
ExecStart=/usr/bin/docker-compose up -d
ExecStop=/usr/bin/docker-compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

Yoqish:
```bash
sudo systemctl daemon-reload
sudo systemctl enable video-chat
sudo systemctl start video-chat
```

## 📊 Monitoring

### Konteyner statusini tekshirish:
```bash
docker-compose ps
docker-compose logs backend
docker-compose logs frontend
```

### Real-time loglar:
```bash
docker-compose logs -f --tail=100
```

### Resurs ishlatilishi:
```bash
docker stats
```

## 🔒 Xavfsizlik

1. **Rate limiting qo'shish** - Nginx da:
```nginx
limit_req_zone $binary_remote_addr zone=videochat:10m rate=10r/s;
limit_req zone=videochat burst=20;
```

2. **CORS sozlamalari** - Backend `main.py` da sozlangan:
```python
allow_origins=["*"]  # Production da domenni yozing
```

3. **Firewall sozlamalari:**
```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 22/tcp
sudo ufw enable
```

## 🐛 Muammolarni hal qilish

### Kamera/Mikrofon ishlamayapti
- HTTPS orqali kirish kerak (WebRTC talabi)
- Brauzerda ruxsat berilganligini tekshiring
- Boshqa ilova kamerani ishlatmayotganini tekshiring

### WebSocket ulanmayapti
- Backend ishlab turganini tekshiring: `docker-compose logs backend`
- Port 8000 ochiq ekanini tekshiring
- CORS sozlamalari to'g'ri ekanini tekshiring

### Video ko'rinmayapti
- ICE candidate almashinuvi loglarini tekshiring
- STUN/TURN serverlar ishlayotganini tekshiring
- Firewall WebRTC portlarini bloklayotgani yo'qligini tekshiring

### Sherik topilmayapti
- Kamida 2 ta foydalanuvchi online bo'lishi kerak
- Backend loglarini tekshiring: `docker-compose logs -f backend`

## 📈 Kengaytirish imkoniyatlari

### TURN server qo'shish (NAT/Firewall uchun):
```javascript
const iceServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    {
      urls: 'turn:your-turn-server.com:3478',
      username: 'username',
      credential: 'password'
    }
  ]
};
```

### Redis bilan session management:
```bash
pip install redis
```

```python
import redis
redis_client = redis.Redis(host='redis', port=6379)
```

### Database qo'shish (chat history):
```bash
pip install sqlalchemy asyncpg
```

### Monitoring dashboard:
- Prometheus + Grafana
- Portainer (Docker monitoring)

## 🤝 Contributing

Pull request yuborishdan oleh:
1. Code style to'g'riligini tekshiring
2. Test yozing
3. Documentation yangilang

## 📝 License

MIT License

## 👨‍💻 Muallif

Sizning ismingiz

## 🙏 Minnatdorchilik

- FastAPI
- React
- WebRTC
- TailwindCSS

---

### 💡 Qo'shimcha ma'lumot

**WebRTC haqida:**
- [WebRTC.org](https://webrtc.org/)
- [MDN WebRTC Guide](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)

**FastAPI haqida:**
- [FastAPI Documentation](https://fastapi.tiangolo.com/)

**Muammo topsangiz:**
- GitHub Issues bo'limiga yozing
- [Telegram guruhiga](https://t.me/your_group) qo'shiling

## 🎯 Roadmap

- [ ] Chat xabarlari (text chat)
- [ ] Foydalanuvchi qidirish filtrlari
- [ ] Report system
- [ ] Admin panel
- [ ] Ko'p xonali chat rooms
- [ ] Screen sharing
- [ ] File yuborish
- [ ] End-to-end encryption

**Omad yor bo'lsin! 🚀**