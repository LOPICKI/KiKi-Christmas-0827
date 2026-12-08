import React, { useEffect, useRef, useState } from 'react';

const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';

export default function GesturePanel({ onGesture, enabled, onEnabledChange }) {
  const videoRef = useRef(null);
  const callbackRef = useRef(onGesture);
  const [status, setStatus] = useState(enabled ? '启动中…' : '已关闭');
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { callbackRef.current = onGesture; }, [onGesture]);

  useEffect(() => {
    if (!enabled) { setStatus('已关闭'); return undefined; }
    let stream;
    let landmarker;
    let frameId;
    let cancelled = false;
    let pinchStart = 0;
    let releaseStart = 0;
    let fistStart = 0;
    let fistFrames = 0;
    let pinchActive = false;
    let openActive = false;
    let fistActive = false;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('摄像头需要 HTTPS 或 localhost');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 360 }, audio: false });
        if (cancelled) { stream.getTracks().forEach((track) => track.stop()); return; }
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_BASE);
        landmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
          runningMode: 'VIDEO', numHands: 1,
          minHandDetectionConfidence: 0.58, minHandPresenceConfidence: 0.55, minTrackingConfidence: 0.55
        });
        if (cancelled) { landmarker.close(); return; }
        setStatus('识别中');
        const loop = () => {
          if (cancelled || !videoRef.current || videoRef.current.readyState < 2) { frameId = requestAnimationFrame(loop); return; }
          const now = performance.now();
          const result = landmarker.detectForVideo(videoRef.current, now);
          const points = result.landmarks?.[0];
          if (points) {
            const index = points[8];
            const distance = Math.hypot(points[4].x - index.x, points[4].y - index.y);
            const open = [8, 12, 16, 20].every((tip, finger) => points[tip].y < points[[5, 9, 13, 17][finger]].y - 0.015);
            const curled = [8, 12, 16, 20].filter((tip, finger) => points[tip].y > points[[5, 9, 13, 17][finger]].y).length;
            if (distance < 0.35) {
              releaseStart = 0;
              if (!pinchStart) pinchStart = now;
              if (!pinchActive && now - pinchStart >= 60) { pinchActive = true; callbackRef.current({ type: 'pinch', x: index.x, y: index.y }); }
            } else if (distance > 0.6) {
              pinchStart = 0;
              if (!releaseStart) releaseStart = now;
              if (pinchActive && now - releaseStart >= 60) { pinchActive = false; callbackRef.current({ type: 'release' }); }
            } else { pinchStart = 0; releaseStart = 0; }
            callbackRef.current({ type: 'cursor', x: index.x, y: index.y });
            if (pinchActive) callbackRef.current({ type: 'grab', x: index.x, y: index.y });
            if (open && !openActive) callbackRef.current({ type: 'open-palm' });
            openActive = open;
            if (curled >= 3) { fistFrames += 1; if (!fistStart) fistStart = now; } else { fistFrames = 0; fistStart = 0; fistActive = false; }
            if (!fistActive && fistFrames >= 3 && now - fistStart >= 120) { fistActive = true; callbackRef.current({ type: 'fist' }); }
          } else {
            if (pinchActive) callbackRef.current({ type: 'release' });
            pinchActive = false; pinchStart = 0; releaseStart = 0; openActive = false;
          }
          frameId = requestAnimationFrame(loop);
        };
        loop();
      } catch (error) {
        console.warn('手势初始化失败', error);
        setStatus(error.message.includes('HTTPS') ? error.message : '模型加载失败或无摄像头权限');
      }
    }
    start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      landmarker?.close();
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [enabled]);

  return <aside className={`gesture-panel ${collapsed ? 'collapsed' : ''}`}>
    <button className="gesture-toggle" onClick={() => setCollapsed((value) => !value)}>{collapsed ? '手势' : '收起'}</button>
    {!collapsed && <><div className="gesture-head"><span className="status-dot" />{status}</div><video ref={videoRef} muted playsInline /><label className="switch"><input type="checkbox" checked={enabled} onChange={(event) => onEnabledChange(event.target.checked)} /><span />摄像头手势</label></>}
  </aside>;
}
