import React, { useEffect, useRef } from 'react';

export default function GesturePanel({ onGesture, enabled, onEnabledChange }) {
  const videoRef = useRef(null);
  const [status, setStatus] = React.useState(enabled ? '启动中…' : '已关闭');
  const [collapsed, setCollapsed] = React.useState(false);

  useEffect(() => {
    if (!enabled) {
      setStatus('已关闭');
      return;
    }
    let stream;
    let hands;
    let animation;
    let cancelled = false;
    let pinchEnter = 0;
    let pinchExit = 0;
    let pinchActive = false;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('不支持摄像头');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 360 }, audio: false });
        if (cancelled) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        const vision = await import('@mediapipe/tasks-vision');
        const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
        hands = await vision.HandLandmarker.createFromOptions(
          { FilesetResolver: vision.FilesetResolver },
          {
            baseOptions: {
              modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
              delegate: 'GPU'
            },
            runningMode: 'VIDEO',
            numHands: 1
          }
        );
        setStatus('识别中');

        const loop = async () => {
          if (cancelled) return;
          const result = hands.detectForVideo(videoRef.current, performance.now());
          if (result.landmarks?.length) {
            const points = result.landmarks[0];
            const thumb = points[4];
            const index = points[8];
            const distance = Math.hypot(thumb.x - index.x, thumb.y - index.y);
            const palmOpen = [8, 12, 16, 20].every((i) => points[i].y < points[5 + (i - 8) / 4 * 4]?.y + 0.12);

            if (distance < 0.35) {
              pinchExit = 0;
              pinchEnter += 16;
              if (pinchEnter >= 60 && !pinchActive) {
                pinchActive = true;
                onGesture({ type: 'pinch', x: index.x, y: index.y, distance });
              }
            } else if (distance > 0.60) {
              pinchEnter = 0;
              pinchExit += 16;
              if (pinchExit >= 60 && pinchActive) {
                pinchActive = false;
                onGesture({ type: 'release' });
              }
            } else {
              pinchEnter = 0;
              pinchExit = 0;
            }

            if (pinchActive) onGesture({ type: 'grab', x: index.x, y: index.y });
            if (palmOpen) onGesture({ type: 'open-palm' });
            onGesture({ type: 'cursor', x: index.x, y: index.y });
          }
          animation = requestAnimationFrame(loop);
        };
        loop();
      } catch (error) {
        setStatus(error.message === '不支持摄像头' ? error.message : '摄像头不可用');
      }
    }
    start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animation);
      hands?.close?.();
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [enabled, onGesture]);

  return (
    <aside className={`gesture-panel ${collapsed ? 'collapsed' : ''}`}>
      <button className="gesture-toggle" onClick={() => setCollapsed((v) => !v)}>{collapsed ? '手势' : '收起'}</button>
      {!collapsed && (
        <>
          <div className="gesture-head"><span className="status-dot" />{status}</div>
          <video ref={videoRef} muted playsInline />
          <label className="switch"><input type="checkbox" checked={enabled} onChange={(e) => onEnabledChange(e.target.checked)} /><span />摄像头手势</label>
        </>
      )}
    </aside>
  );
}
