import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three';
import ChristmasTree from './ChristmasTree.jsx';
import { AuroraSky, StarField, Snow } from './Environment.jsx';
import Ground from './Ground.jsx';
import PhotoFrames from './PhotoFrames.jsx';
import { FloatingStars } from './FloatingStars.jsx';
import GesturePanel from './GesturePanel.jsx';
import { listPhotos, savePhoto, deletePhoto } from './photoDB.js';

const DEFAULTS = { particles: 6000, gifts: 220, balls: 220, mainColor: '#f2be66', accent: '#c42f3e' };

function Scene({ settings, mode, explode, energy, photos, activePhoto, onActivatePhoto, onHoverPhoto, lite }) {
  return <>
    <color attach="background" args={['#050914']} />
    <fog attach="fog" args={['#08131c', 18, 78]} />
    <ambientLight intensity={0.28} />
    <directionalLight position={[12, 18, 8]} intensity={1.35} color="#badfff" />
    <AuroraSky lite={lite} /><StarField lite={lite} /><Snow lite={lite} /><Ground />
    {mode === 'tree' && <ChristmasTree settings={settings} explode={explode} mode={mode} energy={energy} lite={lite} />}
    <FloatingStars active={mode === 'float'} />
    <PhotoFrames photos={photos} activePhotoId={activePhoto} onActivate={onActivatePhoto} onHover={onHoverPhoto} />
  </>;
}

export default function App() {
  const lite = useMemo(() => new URLSearchParams(location.search).has('lite') || matchMedia('(max-width:680px)').matches, []);
  const [settings, setSettings] = useState(DEFAULTS);
  const [mode, setMode] = useState('tree');
  const [explode, setExplode] = useState(false);
  const explodeRef = useRef(false);
  const [energy, setEnergy] = useState(0);
  const [photos, setPhotos] = useState([]);
  const [activePhoto, setActivePhoto] = useState(null);
  const [panel, setPanel] = useState(true);
  const [gesture, setGesture] = useState(false);
  const [playing, setPlaying] = useState(false);
  const analyserRef = useRef(null);
  const audioContextRef = useRef(null);
  const audioRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => { explodeRef.current = explode; }, [explode]);
  useEffect(() => { listPhotos().then(setPhotos).catch((error) => console.warn('相册暂不可用', error)); }, []);

  useEffect(() => {
    let raf;
    const update = () => {
      if (analyserRef.current) {
        const data = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(data);
        const bass = data.slice(0, 32).reduce((sum, value) => sum + value, 0) / 32 / 255;
        setEnergy((value) => value * 0.82 + bass * 0.18);
      } else setEnergy((value) => value * 0.94);
      raf = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(raf);
  }, []);

  async function toggleMusic() {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.src = new URL('./assets/winter.mp3', import.meta.url).href;
      audio.onerror = () => { audio.src = 'https://cdn.pixabay.com/download/audio/2022/11/21/audio_0f3eaad6d0.mp4?filename=christmas-night-126044.mp4'; audio.play().catch(() => setPlaying(false)); };
      audioRef.current = audio;
    }
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
      return;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Web Audio API unavailable');
      if (!analyserRef.current) {
        audioContextRef.current = new AudioContextClass();
        const source = audioContextRef.current.createMediaElementSource(audioRef.current);
        const analyser = audioContextRef.current.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyser.connect(audioContextRef.current.destination);
        analyserRef.current = analyser;
      }
      await audioContextRef.current.resume();
      await audioRef.current.play();
      setPlaying(true);
    } catch (error) {
      console.warn('播放音乐失败', error);
      setPlaying(false);
    }
  }

  async function uploadFiles(event) {
    const valid = [...(event.target.files || [])].filter((file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type));
    for (const file of valid) {
      try {
        const record = await savePhoto(file);
        setPhotos((current) => [record, ...current]);
      } catch (error) { console.error('保存照片失败', error); }
    }
    event.target.value = '';
  }

  async function removeActivePhoto() {
    if (!activePhoto) return;
    await deletePhoto(activePhoto);
    setPhotos((current) => current.filter((photo) => photo.id !== activePhoto));
    setActivePhoto(null);
  }

  function handleGesture(gestureEvent) {
    if (gestureEvent.type === 'open-palm') setMode('float');
    if (gestureEvent.type === 'pinch') setActivePhoto((current) => current || photos[0]?.id || null);
    if (gestureEvent.type === 'release') setActivePhoto(null);
    if (gestureEvent.type === 'fist') setMode('tree');
  }

  return <main>
    <Canvas dpr={lite ? 1 : [1, 1.7]} gl={{ antialias: !lite, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, outputColorSpace: SRGBColorSpace }} camera={{ position: [0, 7.5, 24], fov: 38, near: 0.1, far: 180 }}>
      <Scene settings={settings} mode={mode} explode={explodeRef} energy={energy} photos={photos} activePhoto={activePhoto} onActivatePhoto={(id) => setActivePhoto((current) => current === id ? null : id)} onHoverPhoto={setActivePhoto} lite={lite} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.06} minDistance={10} maxDistance={42} target={[0, 7, 0]} rotateSpeed={0.55} zoomSpeed={0.7} />
      <EffectComposer multisampling={lite ? 0 : 4}><Bloom intensity={0.72} luminanceThreshold={0.48} luminanceSmoothing={0.22} mipmapBlur /><Vignette eskil={false} offset={0.17} darkness={0.72} /></EffectComposer>
    </Canvas>

    <header className="brand"><span>AURORA</span><small>CHRISTMAS · {lite ? 'LITE' : 'CINEMA'}</small></header>
    <nav className="mode-switch"><button className={mode === 'tree' ? 'active' : ''} onClick={() => setMode('tree')}>圣诞树</button><button className={mode === 'float' ? 'active' : ''} onClick={() => setMode('float')}>星光漂浮</button></nav>
    <div className="controls"><button onClick={() => setPanel((value) => !value)} aria-label="布置面板">布置</button><button onClick={toggleMusic}>{playing ? '静音' : '音乐'}</button><button onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setExplode(true); }} onPointerUp={() => setExplode(false)} onPointerCancel={() => setExplode(false)} onLostPointerCapture={() => setExplode(false)}>绽放</button><button onClick={() => fileRef.current?.click()}>相册</button></div>
    <input ref={fileRef} hidden type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={uploadFiles} />

    {panel && <aside className="setup-panel">
      <h2>布置面板</h2>
      <label>粒子数量 <b>{settings.particles}</b><input type="range" min="1000" max="10000" step="500" value={settings.particles} onChange={(event) => setSettings((value) => ({ ...value, particles: Number(event.target.value) }))} /></label>
      <label>主色 <input type="color" value={settings.mainColor} onChange={(event) => setSettings((value) => ({ ...value, mainColor: event.target.value }))} /></label>
      <label>点缀色 <input type="color" value={settings.accent} onChange={(event) => setSettings((value) => ({ ...value, accent: event.target.value }))} /></label>
      <label>金属礼盒 <b>{settings.gifts}</b><input type="range" min="0" max="600" value={settings.gifts} onChange={(event) => setSettings((value) => ({ ...value, gifts: Number(event.target.value) }))} /></label>
      <label>玻璃彩球 <b>{settings.balls}</b><input type="range" min="0" max="600" value={settings.balls} onChange={(event) => setSettings((value) => ({ ...value, balls: Number(event.target.value) }))} /></label>
      <div className="photo-count">相册 {photos.length} 张 {activePhoto && <button onClick={removeActivePhoto}>删除选中</button>}</div>
      <p className="hint">按住「绽放」释放星光 · 拖动旋转 · 滚轮缩放</p>
    </aside>}
    <GesturePanel enabled={gesture} onEnabledChange={setGesture} onGesture={handleGesture} />
  </main>;
}
