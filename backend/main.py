from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from typing import Dict, Set, Optional
import json
import asyncio
import uuid
from datetime import datetime

app = FastAPI(title="Video Chat API")

# CORS sozlamalari
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Foydalanuvchilar va ularning holatlari
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.waiting_users: Set[str] = set()
        self.paired_users: Dict[str, str] = {}
        self.user_names: Dict[str, str] = {}
    
    async def connect(self, user_id: str, websocket: WebSocket, name: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.user_names[user_id] = name
        print(f"✅ User {name} ({user_id}) connected")
    
    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        if user_id in self.waiting_users:
            self.waiting_users.remove(user_id)
        if user_id in self.user_names:
            del self.user_names[user_id]
        
        # Agar juftlangan bo'lsa, sherigini uzish
        partner_id = self.paired_users.get(user_id)
        if partner_id:
            del self.paired_users[user_id]
            if partner_id in self.paired_users:
                del self.paired_users[partner_id]
        
        print(f"❌ User {user_id} disconnected")
    
    async def find_partner(self, user_id: str):
        # Kutayotgan foydalanuvchilardan birini tanlash
        if len(self.waiting_users) > 0:
            # O'zini tanlashdan qochish
            available = self.waiting_users - {user_id}
            if available:
                partner_id = available.pop()
                self.waiting_users.remove(partner_id)
                
                # Juftlikni yaratish
                self.paired_users[user_id] = partner_id
                self.paired_users[partner_id] = user_id
                
                return partner_id
        
        # Kutuvchilar yo'q bo'lsa, kutish ro'yxatiga qo'shish
        self.waiting_users.add(user_id)
        return None
    
    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_json(message)
            except:
                self.disconnect(user_id)
    
    def get_partner(self, user_id: str) -> Optional[str]:
        return self.paired_users.get(user_id)
    
    def unpair(self, user_id: str):
        partner_id = self.paired_users.get(user_id)
        if partner_id:
            del self.paired_users[user_id]
            if partner_id in self.paired_users:
                del self.paired_users[partner_id]
            return partner_id
        return None

manager = ConnectionManager()

@app.get("/")
async def root():
    return {
        "message": "Video Chat API",
        "active_users": len(manager.active_connections),
        "waiting_users": len(manager.waiting_users),
        "paired_users": len(manager.paired_users) // 2
    }

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    # Query parametrlardan ismni olish
    name = websocket.query_params.get("name", "Anonymous")
    
    await manager.connect(user_id, websocket, name)
    
    try:
        # Ulanish xabarini yuborish
        await manager.send_personal_message({
            "type": "connected",
            "user_id": user_id,
            "message": "Successfully connected to server"
        }, user_id)
        
        while True:
            # Xabarni qabul qilish
            data = await websocket.receive_text()
            message = json.loads(data)
            msg_type = message.get("type")
            
            if msg_type == "find_partner":
                # Sherik izlash
                partner_id = await manager.find_partner(user_id)
                
                if partner_id:
                    # Ikkala tomonga ham juftlik topilganini bildirish
                    await manager.send_personal_message({
                        "type": "partner_found",
                        "partner_id": partner_id,
                        "partner_name": manager.user_names.get(partner_id, "Anonymous")
                    }, user_id)
                    
                    await manager.send_personal_message({
                        "type": "partner_found",
                        "partner_id": user_id,
                        "partner_name": manager.user_names.get(user_id, "Anonymous")
                    }, partner_id)
                else:
                    # Kutish holatiga o'tish
                    await manager.send_personal_message({
                        "type": "waiting",
                        "message": "Searching for a partner..."
                    }, user_id)
            
            elif msg_type == "skip":
                # Hozirgi sherikni o'tkazib yuborish
                partner_id = manager.unpair(user_id)
                
                if partner_id:
                    # Sherikka uzilish xabarini yuborish
                    await manager.send_personal_message({
                        "type": "partner_disconnected",
                        "message": "Partner skipped the chat"
                    }, partner_id)
                
                # Yangi sherik izlash
                await manager.send_personal_message({
                    "type": "searching",
                    "message": "Searching for a new partner..."
                }, user_id)
                
                # Avtomatik ravishda yangi sherik izlash
                new_partner_id = await manager.find_partner(user_id)
                if new_partner_id:
                    await manager.send_personal_message({
                        "type": "partner_found",
                        "partner_id": new_partner_id,
                        "partner_name": manager.user_names.get(new_partner_id, "Anonymous")
                    }, user_id)
                    
                    await manager.send_personal_message({
                        "type": "partner_found",
                        "partner_id": user_id,
                        "partner_name": manager.user_names.get(user_id, "Anonymous")
                    }, new_partner_id)
                else:
                    await manager.send_personal_message({
                        "type": "waiting",
                        "message": "Waiting for a partner..."
                    }, user_id)
            
            elif msg_type == "stop":
                # Suhbatni to'xtatish
                partner_id = manager.unpair(user_id)
                
                if partner_id:
                    await manager.send_personal_message({
                        "type": "partner_disconnected",
                        "message": "Partner ended the chat"
                    }, partner_id)
                
                await manager.send_personal_message({
                    "type": "stopped",
                    "message": "Chat stopped"
                }, user_id)
            
            elif msg_type in ["offer", "answer", "ice_candidate"]:
                # WebRTC signaling xabarlari
                partner_id = manager.get_partner(user_id)
                
                if partner_id:
                    # Sherikga signaling xabarini yuborish
                    await manager.send_personal_message({
                        "type": msg_type,
                        "data": message.get("data"),
                        "from": user_id
                    }, partner_id)
    
    except WebSocketDisconnect:
        manager.disconnect(user_id)
        # Sherikga uzilish xabarini yuborish
        partner_id = manager.unpair(user_id)
        if partner_id:
            await manager.send_personal_message({
                "type": "partner_disconnected",
                "message": "Partner disconnected"
            }, partner_id)
    except Exception as e:
        print(f"Error: {e}")
        manager.disconnect(user_id)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)