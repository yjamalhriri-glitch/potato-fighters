export interface RoomPeerState {
  clientId: string;
  displayName: string;
  skinId: string;
  weaponId: string;
  mmr: number;
  ready: boolean;
  micMuted: boolean;
  speaking: boolean;
}

export interface RoomState {
  code: string;
  mode: 'online' | 'ranked' | 'private';
  hostId: string;
  status: 'waiting' | 'playing' | 'finished';
  peers: RoomPeerState[];
}

export interface RoomChatMessage {
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
}

type ListenerMap = {
  onRoomUpdate?: (room: RoomState | null) => void;
  onMatchStart?: (room: RoomState) => void;
  onChat?: (msg: RoomChatMessage) => void;
  onRemoteState?: (senderId: string, state: any) => void;
  onRemoteHit?: (hit: any) => void;
  onError?: (err: string) => void;
  onVoiceStatusChange?: (active: boolean, muted: boolean, speaking: boolean, error?: string) => void;
};

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private clientId = '';
  private room: RoomState | null = null;
  private listeners: ListenerMap = {};

  // WebRTC Voice Chat
  private localStream: MediaStream | null = null;
  private peerConns = new Map<string, RTCPeerConnection>();
  private remoteAudios = new Map<string, HTMLAudioElement>();
  private voiceEnabled = false;
  private micMuted = true;
  private speaking = false;
  private audioCtx: AudioContext | null = null;
  private meterTimer: number | null = null;

  setListeners(listeners: ListenerMap) {
    this.listeners = { ...this.listeners, ...listeners };
  }

  setCombatListeners(
    onRemoteState?: (senderId: string, state: any) => void,
    onRemoteHit?: (hit: any) => void
  ) {
    this.listeners.onRemoteState = onRemoteState;
    this.listeners.onRemoteHit = onRemoteHit;
  }

  getClientId() {
    return this.clientId;
  }

  getRoom() {
    return this.room;
  }

  isVoiceEnabled() {
    return this.voiceEnabled;
  }

  isMicMuted() {
    return this.micMuted;
  }

  private ensureSocket(): Promise<WebSocket> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve(this.ws);
    }
    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${proto}//${window.location.host}/ws`);
      this.ws = socket;

      socket.onopen = () => resolve(socket);
      socket.onerror = () => reject(new Error('WebSocket connection failed'));
      socket.onclose = () => {
        this.room = null;
        this.listeners.onRoomUpdate?.(null);
      };

      socket.onmessage = async (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.type === 'room:joined') {
            this.clientId = msg.clientId;
            this.room = msg.room;
            this.listeners.onRoomUpdate?.(this.room);
            if (this.voiceEnabled) {
              this.connectVoiceToPeers();
            }
          } else if (msg.type === 'room:update') {
            this.room = msg.room;
            this.listeners.onRoomUpdate?.(this.room);
            if (this.voiceEnabled) {
              this.connectVoiceToPeers();
            }
          } else if (msg.type === 'room:error') {
            this.listeners.onError?.(msg.error || 'Room error');
          } else if (msg.type === 'match:start') {
            this.room = msg.room;
            this.listeners.onMatchStart?.(msg.room);
          } else if (msg.type === 'room:chat') {
            this.listeners.onChat?.({
              senderId: msg.senderId,
              senderName: msg.senderName,
              text: msg.text,
              ts: msg.ts,
            });
          } else if (msg.type === 'fighter:state') {
            this.listeners.onRemoteState?.(msg.senderId, msg.state);
          } else if (msg.type === 'combat:hit') {
            this.listeners.onRemoteHit?.(msg.hit);
          } else if (msg.type === 'rtc:offer') {
            await this.handleRtcOffer(msg.senderId, msg.offer);
          } else if (msg.type === 'rtc:answer') {
            await this.handleRtcAnswer(msg.senderId, msg.answer);
          } else if (msg.type === 'rtc:ice') {
            await this.handleRtcIce(msg.senderId, msg.candidate);
          }
        } catch {
          // Ignore invalid messages
        }
      };
    });
  }

  async createRoom(
    mode: 'online' | 'ranked' | 'private',
    player: { clientId: string; displayName: string; skinId: string; weaponId: string; mmr: number }
  ) {
    const ws = await this.ensureSocket();
    ws.send(JSON.stringify({ type: 'room:create', mode, ...player }));
  }

  async quickMatch(
    mode: 'online' | 'ranked',
    player: { clientId: string; displayName: string; skinId: string; weaponId: string; mmr: number }
  ) {
    const ws = await this.ensureSocket();
    ws.send(JSON.stringify({ type: 'room:matchmake', mode, ...player }));
  }

  async joinRoom(
    code: string,
    player: { clientId: string; displayName: string; skinId: string; weaponId: string; mmr: number }
  ) {
    const ws = await this.ensureSocket();
    ws.send(JSON.stringify({ type: 'room:join', code, ...player }));
  }

  leaveRoom() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:leave' }));
    }
    this.room = null;
    this.cleanupVoicePeers();
    this.listeners.onRoomUpdate?.(null);
  }

  setReady(ready: boolean) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:ready', ready }));
    }
  }

  startMatch() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:start' }));
    }
  }

  sendChat(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:chat', text }));
    }
  }

  sendFighterState(state: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'fighter:state', state }));
    }
  }

  sendCombatHit(hit: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'combat:hit', hit }));
    }
  }

  sendMatchOver() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'match:over' }));
    }
  }

  // Real WebRTC Voice Chat Integration
  async toggleVoiceChat(): Promise<void> {
    if (this.voiceEnabled) {
      this.disableVoiceChat();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      this.localStream = stream;
      this.voiceEnabled = true;
      this.micMuted = false;
      this.startSpeakingMonitor(stream);
      this.broadcastVoiceState();
      this.connectVoiceToPeers();
      this.listeners.onVoiceStatusChange?.(true, false, false);
    } catch {
      this.voiceEnabled = false;
      this.micMuted = true;
      this.listeners.onVoiceStatusChange?.(
        false,
        true,
        false,
        'Microphone permission denied or unavailable on this device.'
      );
    }
  }

  toggleMicMute() {
    if (!this.localStream) return;
    this.micMuted = !this.micMuted;
    for (const track of this.localStream.getAudioTracks()) {
      track.enabled = !this.micMuted;
    }
    this.broadcastVoiceState();
    this.listeners.onVoiceStatusChange?.(this.voiceEnabled, this.micMuted, this.speaking);
  }

  disableVoiceChat() {
    this.voiceEnabled = false;
    this.micMuted = true;
    this.speaking = false;
    if (this.meterTimer) {
      window.clearInterval(this.meterTimer);
      this.meterTimer = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    this.cleanupVoicePeers();
    this.broadcastVoiceState();
    this.listeners.onVoiceStatusChange?.(false, true, false);
  }

  private startSpeakingMonitor(stream: MediaStream) {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const src = this.audioCtx.createMediaStreamSource(stream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      this.meterTimer = window.setInterval(() => {
        if (!this.voiceEnabled || this.micMuted) {
          if (this.speaking) {
            this.speaking = false;
            this.broadcastVoiceState();
            this.listeners.onVoiceStatusChange?.(this.voiceEnabled, this.micMuted, false);
          }
          return;
        }
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const nowSpeaking = avg > 14;
        if (nowSpeaking !== this.speaking) {
          this.speaking = nowSpeaking;
          this.broadcastVoiceState();
          this.listeners.onVoiceStatusChange?.(this.voiceEnabled, this.micMuted, this.speaking);
        }
      }, 180);
    } catch {
      // Ignore audio meter fallback
    }
  }

  private broadcastVoiceState() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'voice:state',
          micMuted: this.micMuted,
          speaking: this.speaking,
        })
      );
    }
  }

  private async connectVoiceToPeers() {
    if (!this.room || !this.localStream) return;
    for (const peer of this.room.peers) {
      if (peer.clientId === this.clientId) continue;
      if (this.peerConns.has(peer.clientId)) continue;
      if (this.clientId < peer.clientId) {
        await this.createPeerConnection(peer.clientId, true);
      }
    }
  }

  private async createPeerConnection(peerId: string, createOffer: boolean): Promise<RTCPeerConnection> {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    this.peerConns.set(peerId, pc);

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (e) => {
      if (e.candidate && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(
          JSON.stringify({
            type: 'rtc:ice',
            targetId: peerId,
            candidate: e.candidate,
          })
        );
      }
    };

    pc.ontrack = (e) => {
      let audio = this.remoteAudios.get(peerId);
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
        this.remoteAudios.set(peerId, audio);
      }
      audio.srcObject = e.streams[0];
    };

    if (createOffer) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.ws?.send(JSON.stringify({ type: 'rtc:offer', targetId: peerId, offer }));
    }

    return pc;
  }

  private async handleRtcOffer(senderId: string, offer: RTCSessionDescriptionInit) {
    let pc = this.peerConns.get(senderId);
    if (!pc) {
      pc = await this.createPeerConnection(senderId, false);
    }
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    this.ws?.send(JSON.stringify({ type: 'rtc:answer', targetId: senderId, answer }));
  }

  private async handleRtcAnswer(senderId: string, answer: RTCSessionDescriptionInit) {
    const pc = this.peerConns.get(senderId);
    if (pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
    }
  }

  private async handleRtcIce(senderId: string, candidate: RTCIceCandidateInit) {
    const pc = this.peerConns.get(senderId);
    if (pc) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }

  private cleanupVoicePeers() {
    for (const pc of this.peerConns.values()) {
      pc.close();
    }
    this.peerConns.clear();
    for (const audio of this.remoteAudios.values()) {
      audio.srcObject = null;
    }
    this.remoteAudios.clear();
  }
}

export const multiplayerClient = new MultiplayerClient();
