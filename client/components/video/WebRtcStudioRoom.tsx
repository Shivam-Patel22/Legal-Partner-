'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Radio,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { API_BASE_URL, apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';

interface WebRtcStudioRoomProps {
  mode: 'consultation' | 'workshop';
  roomId: string;
  peerUserIds: string[];
  iceServers: RTCIceServer[];
  signalEventName: 'consultation:signal' | 'workshop:signal';
  title: string;
  onLeave: () => void;
  onEndSession?: () => void;
  isHost?: boolean;
}

export function WebRtcStudioRoom({
  mode,
  roomId,
  peerUserIds,
  iceServers,
  signalEventName,
  title,
  onLeave,
  onEndSession,
  isHost = false,
}: WebRtcStudioRoomProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const [remoteStreams, setRemoteStreams] = useState<Array<{ peerId: string; stream: MediaStream }>>([]);

  const [camEnabled, setCamEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [connStatus, setConnStatus] = useState<'Waiting' | 'Connecting' | 'Connected'>('Waiting');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [mediaError, setMediaError] = useState('');

  const sendSignal = useCallback(
    async (
      targetUserId: string,
      signalType: 'offer' | 'answer' | 'ice-candidate' | 'leave',
      payload: Record<string, unknown> = {}
    ) => {
      const endpoint =
        mode === 'consultation'
          ? `/consultations/sessions/${roomId}/signal`
          : `/workshops/${roomId}/signal`;
      await apiClient(endpoint, {
        method: 'POST',
        body: JSON.stringify(
          mode === 'consultation'
            ? { signalType, payload }
            : { targetUserId, signalType, payload }
        ),
      });
    },
    [mode, roomId]
  );

  const createPeerConnection = useCallback(
    (peerId: string) => {
      const existing = peersRef.current.get(peerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({ iceServers });
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          sendSignal(peerId, 'ice-candidate', { candidate: ev.candidate.toJSON() });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') setConnStatus('Connected');
        else if (pc.connectionState === 'connecting') setConnStatus('Connecting');
      };

      pc.ontrack = (ev) => {
        const [stream] = ev.streams;
        if (!stream) return;
        setConnStatus('Connected');
        setRemoteStreams((prev) => {
          if (prev.some((p) => p.peerId === peerId)) return prev;
          return [...prev, { peerId, stream }];
        });
      };

      peersRef.current.set(peerId, pc);
      return pc;
    },
    [iceServers, sendSignal]
  );

  useEffect(() => {
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const peersSnapshot = peersRef.current;

    async function initMediaAndSignals() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch {
        setMediaError('Camera/microphone permission not granted. Audio/video tracks are muted.');
      }

      // Initiate offers to any peers already present
      for (const pid of peerUserIds) {
        const pc = createPeerConnection(pid);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        setConnStatus('Connecting');
        await sendSignal(pid, 'offer', { sdp: offer.sdp, type: offer.type });
      }
    }

    initMediaAndSignals();

    const es = new EventSource(`${API_BASE_URL}/realtime/stream`, { withCredentials: true });
    es.addEventListener(signalEventName, async (event) => {
      try {
        const parsed = JSON.parse((event as MessageEvent).data);
        const data = parsed?.payload || {};
        const fromUserId = String(data.fromUserId || '');
        const sigType = String(data.signalType || '');
        const payload = (data.payload || {}) as Record<string, unknown>;
        if (!fromUserId) return;

        if (sigType === 'peer-joined') {
          const pc = createPeerConnection(fromUserId);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          setConnStatus('Connecting');
          await sendSignal(fromUserId, 'offer', { sdp: offer.sdp, type: offer.type });
        } else if (sigType === 'offer' && payload.sdp) {
          const pc = createPeerConnection(fromUserId);
          await pc.setRemoteDescription(
            new RTCSessionDescription({ type: 'offer', sdp: String(payload.sdp) })
          );
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await sendSignal(fromUserId, 'answer', { sdp: answer.sdp, type: answer.type });
        } else if (sigType === 'answer' && payload.sdp) {
          const pc = peersRef.current.get(fromUserId);
          if (pc) {
            await pc.setRemoteDescription(
              new RTCSessionDescription({ type: 'answer', sdp: String(payload.sdp) })
            );
          }
        } else if (sigType === 'ice-candidate' && payload.candidate) {
          const pc = peersRef.current.get(fromUserId);
          if (pc) {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate as RTCIceCandidateInit));
          }
        } else if (sigType === 'leave' || sigType === 'session-ended') {
          const pc = peersRef.current.get(fromUserId);
          pc?.close();
          peersRef.current.delete(fromUserId);
          setRemoteStreams((prev) => prev.filter((p) => p.peerId !== fromUserId));
          if (sigType === 'session-ended') onLeave();
        }
      } catch {
        // Ignore malformed SSE packets
      }
    });

    return () => {
      active = false;
      es.close();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      peersSnapshot.forEach((pc) => pc.close());
      peersSnapshot.clear();
    };
  }, [peerUserIds, signalEventName, createPeerConnection, sendSignal, onLeave]);

  const toggleCam = () => {
    const tracks = localStreamRef.current?.getVideoTracks() || [];
    tracks.forEach((t) => {
      t.enabled = !camEnabled;
    });
    setCamEnabled((p) => !p);
  };

  const toggleMic = () => {
    const tracks = localStreamRef.current?.getAudioTracks() || [];
    tracks.forEach((t) => {
      t.enabled = !micEnabled;
    });
    setMicEnabled((p) => !p);
  };

  const toggleScreenShare = async () => {
    if (!screenSharing) {
      try {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = displayStream.getVideoTracks()[0];
        peersRef.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          sender?.replaceTrack(screenTrack);
        });
        screenTrack.onended = () => setScreenSharing(false);
        setScreenSharing(true);
      } catch {
        // User cancelled screen share
      }
    } else {
      const camTrack = localStreamRef.current?.getVideoTracks()[0];
      if (camTrack) {
        peersRef.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          sender?.replaceTrack(camTrack);
        });
      }
      setScreenSharing(false);
    }
  };

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div className="rounded-2xl border border-[#DCD8D1] bg-[#151515] text-white overflow-hidden">
      <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#4F9692]" />
          <span className="font-semibold">{title}</span>
          <span className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] inline-flex items-center gap-1">
            <Radio className="w-3 h-3 text-[#4F9692]" /> {connStatus}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-white/70 inline-flex items-center gap-1 font-mono">
            <Clock className="w-3.5 h-3.5" /> {mm}:{ss}
          </span>
          <span className="text-[11px] text-white/60">Recording Disabled</span>
        </div>
      </div>

      {mediaError && (
        <div className="px-4 py-2 bg-amber-950/60 text-amber-200 text-xs">{mediaError}</div>
      )}

      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[320px]">
        <div className="relative rounded-xl overflow-hidden bg-black/60 border border-white/10 aspect-video">
          <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[11px]">
            You ({camEnabled ? 'Camera On' : 'Camera Off'})
          </span>
        </div>

        {remoteStreams.length === 0 ? (
          <div className="rounded-xl bg-black/40 border border-white/10 aspect-video flex items-center justify-center text-xs text-white/60 p-4 text-center">
            Waiting for other participant(s) to join the encrypted WebRTC room...
          </div>
        ) : (
          remoteStreams.map((r, i) => (
            <RemoteVideoTile key={r.peerId} stream={r.stream} label={`Participant ${i + 1}`} />
          ))
        )}
      </div>

      <div className="px-4 py-3 border-t border-white/10 flex flex-wrap items-center justify-center gap-2.5">
        <Button variant="outline" onClick={toggleMic} className="!text-white !border-white/25">
          {micEnabled ? <Mic className="w-4 h-4 mr-1" /> : <MicOff className="w-4 h-4 mr-1 text-rose-400" />}
          {micEnabled ? 'Mute' : 'Unmute'}
        </Button>
        <Button variant="outline" onClick={toggleCam} className="!text-white !border-white/25">
          {camEnabled ? <Video className="w-4 h-4 mr-1" /> : <VideoOff className="w-4 h-4 mr-1 text-rose-400" />}
          {camEnabled ? 'Stop Video' : 'Start Video'}
        </Button>
        <Button variant="outline" onClick={toggleScreenShare} className="!text-white !border-white/25">
          <MonitorUp className="w-4 h-4 mr-1" /> {screenSharing ? 'Stop Share' : 'Share Screen'}
        </Button>
        <Button
          variant="destructive"
          onClick={async () => {
            for (const pid of peerUserIds) {
              await sendSignal(pid, 'leave');
            }
            onLeave();
          }}
        >
          <PhoneOff className="w-4 h-4 mr-1" /> Leave
        </Button>
        {isHost && onEndSession && (
          <Button variant="secondary" onClick={onEndSession}>
            End Session for All
          </Button>
        )}
      </div>
    </div>
  );
}

function RemoteVideoTile({ stream, label }: { stream: MediaStream; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="relative rounded-xl overflow-hidden bg-black/60 border border-white/10 aspect-video">
      <video ref={ref} autoPlay playsInline className="w-full h-full object-cover" />
      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[11px]">{label}</span>
    </div>
  );
}
