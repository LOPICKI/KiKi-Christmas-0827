import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Preload } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three';
import ChristmasTree from './ChristmasTree.jsx';
import { AuroraSky, StarField, Snow } from './Environment.jsx';
import Ground from './Ground.jsx';
import PhotoFrames from './PhotoFrames.jsx';
import { FloatingStars } from './FloatingStars.jsx';
import GesturePanel from './GesturePanel.jsx';
import { listPhotos, savePhoto } from './photoDB.js';

const DEFAULTS={particles:6000,gifts:220,balls:220,mainColor:'#f2be66',accent:'#c42f3e'};

function Scene({settings,mode,explode,energy,photos,activePhoto,onActivatePhoto,onHoverPhoto,lite}){
  return <>
    <color attach="background" args={["#050914"]}/>
    <fog attach="fog" args={["#08131c",18,78]}/>
    <ambientLight intensity={.18}/>
    <directionalLight position={[12,18,8]} intensity={1.35} color="#badfff"/> 
    <AuroraSky lite={lite}/><StarField lite={lite}/><Snow lite={lite}/><Ground/>
    {mode==='tree'&&<ChristmasTree settings={settings} explode={explode} mode={mode} energy={energy} lite={lite}/>}
    <FloatingStars active={mode==='float'}/>
    <PhotoFrames photos={photos} activePhotoId={activePhoto} onActivate={onActivatePhoto} onHover={onHoverPhoto}/>
  </>;
}

export default function App(){
  const params=new URLSearchParams(location.search); const lite=params.has('lite')||matchMedia('(max-width:680px)').matches;
  const [settings,setSettings]=useState(DEFAULTS); const [mode,setMode]=useState('tree');
  const [explode,setExplode]=useState(false); const explodeRef=useRef(false); useEffect(()=>{explodeRef.current=explode},[explode]);
  const [energy,setEnergy]=useState(0); const [photos,setPhotos]=useState([]); const [activePhoto,setActivePhoto]=useState(null); const [hoverPhoto,setHoverPhoto]=useState(null);
  const [panel,setPanel]=useState(true); const [gesture,setGesture]=useState(false); const [track,setTrack]=useState(null); const [playing,setPlaying]=useState(false);
  const analyserRef=useRef(null); const audioRef=useRef(null); const fileRef=useRef(null);

  useEffect(()=>{listPhotos().then(setPhotos).catch(()=>{});},[]);

  useEffect(()=>{
    let raf; const update=()=>{if(analyserRef.current){const data=new Uint8Array(analyserRef.current.frequencyBinCount);analyserRef.current.getByteFrequencyData(data);const bass=data.slice(0,32).reduce((a,b)=>a+b,0)/32/255;setEnergy(v=>v*.88+bass*.12);}else if(playing){setEnergy(v=>v*.9+.03);}raf=requestAnimationFrame(update);}update();return()=>cancelAnimationFrame(raf);
  },[playing]);

  async function toggleMusic(){
    if(!audioRef.current){audioRef.current=new Audio();audioRef.current.crossOrigin='anonymous';audioRef.current.loop=true;}
    if(!playing){
      try{
        if(!analyserRef.current){const ctx=new AudioContext();const source=ctx.createMediaElementSource(audioRef.current);const analyser=ctx.createAnalyser();analyser.fftSize=256;source.connect(analyser);analyser.connect(ctx.destination);analyserRef.current=analyser;}
        if(!audioRef.current.src){audioRef.current.src='https://cdn.pixabay.com/download/audio/2022/11/21/audio_0f3eaad6d0.mp4?filename=christmas-night-126044.mp4';}
        await audioRef.current.play();setPlaying(true);
      }catch{setPlaying(false);}
    }else{audioRef.current.pause();setPlaying(false);}
  }

  async function uploadFiles(e){const valid=[...e.target.files].filter(f=>/^image\/jpe?g|png|webp$/i.test(f.type));for(const file of valid){const record=await savePhoto(file);setPhotos(p=>[record,...p]);}}
  function handleGesture(g){if(g.type==='open-palm')setMode('float');if(g.type==='pinch'){}if(g.type==='release')setExplode(false);}

  return <main>
    <Canvas dpr={lite?[1,1]:[1,1.7]} gl={{antialias:!lite,powerPreference:'high-performance',toneMapping:ACESFilmicToneMapping,outputColorSpace:SRGBColorSpace}} camera={{position:[0,7.5,24],fov:38,near:.1,far:180}} shadows={!lite}>
      <Scene settings={settings} mode={mode} explode={explodeRef} energy={energy} photos={photos} activePhoto={activePhoto} onActivatePhoto={(id)=>setActivePhoto(v=>v===id?null:id)} onHoverPhoto={setHoverPhoto} lite={lite}/>
      <OrbitControls makeDefault enableDamping dampingFactor=.06 minDistance={10} maxDistance={42} target={[0,7,0]} rotateSpeed=.55 zoomSpeed=.7/>
      <EffectComposer multisampling={lite?0:4}><Bloom intensity={.72} luminanceThreshold={.48} luminanceSmoothing=.22 mipmapBlur/><Vignette eskil={false} offset={.17} darkness={.72}/></EffectComposer>
      <Preload all/>
    </Canvas>

    <header className="brand"><span>AURORA</span><small>CHRISTMAS · {lite?'LITE':'CINEMA'}</small></header>
    <nav className="mode-switch"><button className={mode==='tree'?'active':''} onClick={()=>setMode('tree')}>圣诅树</button><button className={mode==='float'?'active':''} onClick={()=>setMode('float')}>星光漂浮</button></nav>
    <div className="controls"><button onClick={()=>setPanel(v=>!v)} aria-label="布置面板">布置</button><button onClick={toggleMusic}>{playing?'静音':'音乐'}</button><button onPointerDown={()=>setExplode(true)} onPointerUp={()=>setExplode(false)} onPointerLeave={()=>setExplode(false)}>绽放</button><button onClick={()=>fileRef.current?.click()}>相册</button></div>
    <input ref={fileRef} hidden type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={uploadFiles}/>

    {panel&&<aside className="setup-panel">
      <h2>布置面板</h2><label>粒子数量 <b>{settings.particles}</b><input type="range" min="1000" max="10000" step="500" value={settings.particles} onChange={e=>setSettings(v=>({...v,particles:+e.target.value}))}/></label>
      <label>主色 <input type="color" value={settings.mainColor} onChange={e=>setSettings(v=>({...v,mainColor:e.target.value}))}/></label>
      <label>点缀色 <input type="color" value={settings.accent} onChange={e=>setSettings(v=>({...v,accent:e.target.value}))}/></label>
      <label>金属礼盒 <b>{settings.gifts}</b><input type="range" min="0" max="600" value={settings.gifts} onChange={e=>setSettings(v=>({...v,gifts:+e.target.value}))}/></label>
      <label>玻璃彩球 <b>{settings.balls}</b><input type="range" min="0" max="600" value={settings.balls} onChange={e=>setSettings(v=>({...v,balls:+e.target.value}))}/></label>
      <div className="photo-count">相册 {photos.length} 张</div>
    </aside>}

    <GesturePanel enabled={gesture} onEnabledChange={setGesture} onGesture={handleGesture}/>
  </main>;
}
