import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';

export type CameraStatus = 'idle' | 'starting' | 'active' | 'error';

interface CameraStreamContextType {
  cameraActive: boolean;
  cameraStatus: CameraStatus;
  cameraError: string | null;
  startCamera: (punchInTime?: string | null) => Promise<void>;
  stopCamera: () => void;
}

const CameraStreamContext = createContext<CameraStreamContextType | undefined>(undefined);

export const getCameraWebSocketUrl = (token: string, mode: 'broadcast' | 'view'): string => {
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const httpOrigin = apiBase.replace(/\/api\/?$/, '');
  const wsOrigin = httpOrigin.replace(/^http/i, 'ws');
  return `${wsOrigin}/ws/camera?token=${encodeURIComponent(token)}&mode=${mode}`;
};

export const CameraStreamProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const frameIntervalRef = useRef<number | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const shouldBeActiveRef = useRef<boolean>(false);
  const punchInRef = useRef<string | null>(null);

  const cleanupSocketAndIntervals = useCallback(() => {
    if (frameIntervalRef.current !== null) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stream:stop' }));
        }
        wsRef.current.close();
      } catch {
        // ignore close errors
      }
      wsRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    shouldBeActiveRef.current = false;
    punchInRef.current = null;
    cleanupSocketAndIntervals();

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
      videoRef.current = null;
    }
    canvasRef.current = null;
    setCameraStatus('idle');
    setCameraError(null);
  }, [cleanupSocketAndIntervals]);

  const connectBroadcasterSocket = useCallback(() => {
    if (!token || !shouldBeActiveRef.current) return;

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      return;
    }

    const ws = new WebSocket(getCameraWebSocketUrl(token, 'broadcast'));
    wsRef.current = ws;

    ws.onopen = () => {
      if (!shouldBeActiveRef.current) {
        ws.close();
        return;
      }

      ws.send(
        JSON.stringify({
          type: 'stream:start',
          punchIn: punchInRef.current,
        })
      );

      if (frameIntervalRef.current !== null) {
        window.clearInterval(frameIntervalRef.current);
      }

      frameIntervalRef.current = window.setInterval(() => {
        if (
          !shouldBeActiveRef.current ||
          ws.readyState !== WebSocket.OPEN ||
          !videoRef.current ||
          videoRef.current.readyState < 2
        ) {
          return;
        }

        const video = videoRef.current;
        const vw = video.videoWidth || 480;
        const vh = video.videoHeight || 360;
        const targetWidth = Math.min(480, vw);
        const targetHeight = Math.round((vh / vw) * targetWidth) || 360;

        if (!canvasRef.current) {
          canvasRef.current = document.createElement('canvas');
        }
        const canvas = canvasRef.current;
        if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
          canvas.width = targetWidth;
          canvas.height = targetHeight;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
        const frame = canvas.toDataURL('image/jpeg', 0.65);

        ws.send(
          JSON.stringify({
            type: 'stream:frame',
            frame,
            punchIn: punchInRef.current,
          })
        );
      }, 250);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'stream:force-stop') {
          stopCamera();
        }
      } catch {
        // ignore invalid messages
      }
    };

    ws.onclose = () => {
      if (frameIntervalRef.current !== null) {
        window.clearInterval(frameIntervalRef.current);
        frameIntervalRef.current = null;
      }
      if (shouldBeActiveRef.current && reconnectTimerRef.current === null) {
        reconnectTimerRef.current = window.setTimeout(() => {
          reconnectTimerRef.current = null;
          connectBroadcasterSocket();
        }, 3000);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [token, stopCamera]);

  const startCamera = useCallback(
    async (punchInTime?: string | null) => {
      if (!token) return;
      if (punchInTime !== undefined) {
        punchInRef.current = punchInTime;
      }

      if (streamRef.current && shouldBeActiveRef.current) {
        setCameraStatus('active');
        setCameraError(null);
        connectBroadcasterSocket();
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraStatus('error');
        setCameraError('Camera access is not supported by this browser or context.');
        return;
      }

      try {
        setCameraStatus('starting');
        setCameraError(null);

        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 480 },
            height: { ideal: 360 },
            facingMode: 'user',
          },
          audio: false,
        });

        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.srcObject = mediaStream;
        await video.play();

        streamRef.current = mediaStream;
        videoRef.current = video;
        shouldBeActiveRef.current = true;
        setCameraStatus('active');

        mediaStream.getVideoTracks().forEach((track) => {
          track.onended = () => {
            stopCamera();
          };
        });

        connectBroadcasterSocket();
      } catch (err: any) {
        shouldBeActiveRef.current = false;
        setCameraStatus('error');
        const msg =
          err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
            ? 'Camera permission denied. Please allow camera access in browser settings.'
            : err?.name === 'NotFoundError'
            ? 'No webcam detected on this device.'
            : 'Unable to turn on camera after punch-in.';
        setCameraError(msg);
      }
    },
    [token, connectBroadcasterSocket, stopCamera]
  );

  // Resume camera automatically on page reload if employee is already punched in today
  useEffect(() => {
    if (!token || user?.role !== 'employee') return;

    let cancelled = false;
    const syncAttendanceCamera = async () => {
      try {
        const res = await api.get('/attendance/my-attendance');
        const today = res.data?.today;
        if (!cancelled && today?.punch_in && !today?.punch_out) {
          await startCamera(today.punch_in);
        }
      } catch {
        // ignore startup sync errors
      }
    };

    syncAttendanceCamera();

    return () => {
      cancelled = true;
    };
  }, [token, user?.role, startCamera]);

  // Ensure camera shuts down on unmount / logout
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return (
    <CameraStreamContext.Provider
      value={{
        cameraActive: cameraStatus === 'active',
        cameraStatus,
        cameraError,
        startCamera,
        stopCamera,
      }}
    >
      {children}
    </CameraStreamContext.Provider>
  );
};

export const useCameraStream = (): CameraStreamContextType => {
  const ctx = useContext(CameraStreamContext);
  if (!ctx) {
    throw new Error('useCameraStream must be used within a CameraStreamProvider');
  }
  return ctx;
};
