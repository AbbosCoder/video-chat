import React, { useState, useRef, useEffect } from 'react';
import { Video, VideoOff, Mic, MicOff, PhoneOff, SkipForward, Users } from 'lucide-react';

const App = () => {
  const [name, setName] = useState('');
  const [isNameSet, setIsNameSet] = useState(false);
  const [userId, setUserId] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [partnerId, setPartnerId] = useState(null);
  const [partnerName, setPartnerName] = useState('');
  const [status, setStatus] = useState('');
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  
  const wsRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);

  const iceServers = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  const getLocalStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true
        }
      });
      localStreamRef.current = stream;
      
      // Video elementga stream bog'lash
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        // Ensure video plays
        localVideoRef.current.onloadedmetadata = () => {
          localVideoRef.current.play().catch(e => console.log('Play error:', e));
        };
      }
      
      console.log('✅ Local stream obtained:', stream.getTracks().map(t => t.kind));
      return stream;
    } catch (err) {
      console.error('Error accessing media devices:', err);
      setStatus('❌ Kamera yoki mikrofonga kirish rad etildi');
      alert('Kamera/mikrofonga ruxsat bering!');
      return null;
    }
  };

  const connectWebSocket = () => {
    const newUserId = `user_${Math.random().toString(36).substr(2, 9)}`;
    setUserId(newUserId);
    
    // Production va development URL
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsHost = window.location.hostname;
    
    // Agar localhost bo'lsa port qo'shamiz, yo'qsa yo'q
    const wsPort = wsHost === 'localhost' ? ':8000' : '';
    const wsUrl = `${wsProtocol}//${wsHost}${wsPort}/ws/${newUserId}?name=${encodeURIComponent(name)}`;
    
    console.log('🔌 Connecting to:', wsUrl);
    const ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
      setStatus('✅ Serverga ulandi');
    };
    
    ws.onmessage = async (event) => {
      const message = JSON.parse(event.data);
      console.log('Received:', message);
      
      switch (message.type) {
        case 'connected':
          setStatus('🔍 Sherik izlanmoqda...');
          ws.send(JSON.stringify({ type: 'find_partner' }));
          break;
          
        case 'waiting':
          setStatus('⏳ Sherik kutilmoqda...');
          break;
          
        case 'partner_found':
          setPartnerId(message.partner_id);
          setPartnerName(message.partner_name);
          setStatus(`🎉 ${message.partner_name} bilan bog'landi`);
          await createOffer();
          break;
          
        case 'partner_disconnected':
          setStatus('❌ Sherik uzildi');
          closeConnection();
          break;
          
        case 'offer':
          await handleOffer(message.data);
          break;
          
        case 'answer':
          await handleAnswer(message.data);
          break;
          
        case 'ice_candidate':
          await handleIceCandidate(message.data);
          break;
          
        case 'stopped':
          setStatus('⏹️ Suhbat to\'xtatildi');
          closeConnection();
          break;
          
        case 'searching':
          setStatus('🔄 Yangi sherik izlanmoqda...');
          break;
      }
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setStatus('❌ Ulanishda xatolik');
    };
    
    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
      setStatus('❌ Serverdan uzildi');
    };
    
    wsRef.current = ws;
  };

  const createPeerConnection = () => {
    const pc = new RTCPeerConnection(iceServers);
    
    // Local stream qo'shish
    if (localStreamRef.current) {
      console.log('Adding local tracks to peer connection...');
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current);
        console.log('Added track:', track.kind);
      });
    }
    
    // Remote stream olish
    pc.ontrack = (event) => {
      console.log('✅ Received remote track:', event.track.kind);
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
        remoteVideoRef.current.onloadedmetadata = () => {
          remoteVideoRef.current.play().catch(e => console.log('Remote play error:', e));
        };
      }
    };
    
    pc.onicecandidate = (event) => {
      if (event.candidate && wsRef.current) {
        wsRef.current.send(JSON.stringify({
          type: 'ice_candidate',
          data: event.candidate
        }));
      }
    };
    
    pc.onconnectionstatechange = () => {
      console.log('🔌 Connection state:', pc.connectionState);
      if (pc.connectionState === 'connected') {
        setStatus('🎉 Bog\'landi! Suhbat boshlandi');
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setStatus('❌ Ulanish uzildi');
      }
    };
    
    pc.oniceconnectionstatechange = () => {
      console.log('🧊 ICE state:', pc.iceConnectionState);
    };
    
    peerConnectionRef.current = pc;
    return pc;
  };

  const createOffer = async () => {
    const pc = createPeerConnection();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    
    wsRef.current.send(JSON.stringify({
      type: 'offer',
      data: offer
    }));
  };

  const handleOffer = async (offer) => {
    const pc = createPeerConnection();
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    
    wsRef.current.send(JSON.stringify({
      type: 'answer',
      data: answer
    }));
  };

  const handleAnswer = async (answer) => {
    if (peerConnectionRef.current) {
      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
    }
  };

  const handleIceCandidate = async (candidate) => {
    if (peerConnectionRef.current) {
      await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
    }
  };

  const closeConnection = () => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    setPartnerId(null);
    setPartnerName('');
  };

  const handleStartChat = async () => {
    if (name.trim()) {
      setIsNameSet(true);
      setStatus('📹 Kamera ochilmoqda...');
      
      const stream = await getLocalStream();
      if (stream) {
        console.log('✅ Stream ready, connecting to server...');
        setStatus('🔗 Serverga ulanilmoqda...');
        connectWebSocket();
      } else {
        setIsNameSet(false);
        setStatus('❌ Kameraga ulanib bo\'lmadi');
      }
    }
  };

  const handleSkip = () => {
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'skip' }));
      closeConnection();
      setStatus('🔄 Yangi sherik izlanmoqda...');
    }
  };

  const handleStop = () => {
    if (wsRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'stop' }));
      wsRef.current.close();
    }
    closeConnection();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    setIsNameSet(false);
    setIsConnected(false);
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setVideoEnabled(videoTrack.enabled);
      }
    }
  };

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setAudioEnabled(audioTrack.enabled);
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 flex items-center justify-center p-4">
      {!isNameSet ? (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 max-w-md w-full shadow-2xl border border-white/20">
          <div className="text-center mb-8">
            <div className="bg-gradient-to-r from-purple-500 to-blue-500 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="text-white" size={40} />
            </div>
            <h1 className="text-4xl font-bold text-white mb-2">Gaplashamiz</h1>
            <p className="text-gray-300">Random odamlar bilan video chat</p>
          </div>
          
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Ismingizni kiriting"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              onKeyPress={(e) => e.key === 'Enter' && handleStartChat()}
            />
            
            <button
              onClick={handleStartChat}
              disabled={!name.trim()}
              className="w-full py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg font-semibold hover:from-purple-600 hover:to-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              Chat Boshlash
            </button>
          </div>
          
          <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
            <p className="text-yellow-200 text-sm">
              ⚠️ Kamera va mikrofonga ruxsat berish kerak bo'ladi
            </p>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-6xl">
          <div className="bg-white/10 backdrop-blur-lg rounded-t-2xl p-4 border border-white/20 border-b-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-r from-purple-500 to-blue-500 w-10 h-10 rounded-full flex items-center justify-center">
                  <Users className="text-white" size={20} />
                </div>
                <div>
                  <h2 className="text-white font-semibold">Gaplashamiz</h2>
                  <p className="text-gray-300 text-sm">{status}</p>
                </div>
              </div>
              {partnerName && (
                <div className="bg-green-500/20 px-4 py-2 rounded-full border border-green-500/30">
                  <p className="text-green-200 font-medium">🎯 {partnerName}</p>
                </div>
              )}
            </div>
          </div>
          
          <div className="bg-black/40 backdrop-blur-lg rounded-b-2xl border border-white/20 border-t-0 overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
              <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden shadow-xl">
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
                {!partnerId && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800">
                    <div className="text-center animate-pulse">
                      <Users className="text-gray-600 mx-auto mb-3" size={64} />
                      <p className="text-gray-400 text-lg font-medium">Sherik kutilmoqda...</p>
                    </div>
                  </div>
                )}
                {partnerId && (
                  <div className="absolute top-3 left-3 bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-2 rounded-full shadow-lg">
                    <p className="text-white font-semibold">{partnerName}</p>
                  </div>
                )}
              </div>
              
              <div className="relative aspect-video bg-gray-900 rounded-lg overflow-hidden shadow-xl">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover mirror"
                  style={{ transform: 'scaleX(-1)' }}
                />
                <div className="absolute top-3 left-3 bg-gradient-to-r from-purple-500 to-blue-500 px-4 py-2 rounded-full shadow-lg">
                  <p className="text-white font-semibold">Siz - {name}</p>
                </div>
                {!videoEnabled && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80">
                    <VideoOff className="text-white" size={48} />
                  </div>
                )}
              </div>
            </div>
            
            <div className="p-6 flex items-center justify-center gap-4">
              <button
                onClick={toggleVideo}
                title={videoEnabled ? "Kamerani o'chirish" : "Kamerani yoqish"}
                className={`p-5 rounded-full transition-all transform hover:scale-110 shadow-lg ${
                  videoEnabled
                    ? 'bg-white/20 hover:bg-white/30'
                    : 'bg-red-500 hover:bg-red-600'
                }`}
              >
                {videoEnabled ? (
                  <Video className="text-white" size={24} />
                ) : (
                  <VideoOff className="text-white" size={24} />
                )}
              </button>
              
              <button
                onClick={toggleAudio}
                title={audioEnabled ? "Mikrofonni o'chirish" : "Mikrofonni yoqish"}
                className={`p-5 rounded-full transition-all transform hover:scale-110 shadow-lg ${
                  audioEnabled
                    ? 'bg-white/20 hover:bg-white/30'
                    : 'bg-red-500 hover:bg-red-600'
                }`}
              >
                {audioEnabled ? (
                  <Mic className="text-white" size={24} />
                ) : (
                  <MicOff className="text-white" size={24} />
                )}
              </button>
              
              <button
                onClick={handleSkip}
                disabled={!partnerId}
                title="Keyingi sherik"
                className="p-5 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 rounded-full transition-all transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              >
                <SkipForward className="text-white" size={24} />
              </button>
              
              <button
                onClick={handleStop}
                title="Suhbatni yakunlash"
                className="p-5 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 rounded-full transition-all transform hover:scale-110 shadow-lg"
              >
                <PhoneOff className="text-white" size={24} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;