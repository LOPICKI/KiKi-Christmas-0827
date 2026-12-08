import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, Color, DoubleSide, LinearFilter, SRGBColorSpace, Vector3 } from 'three';

export default function PhotoFrames({ photos, activePhotoId, onActivate, pmremTexture, onHover }) {
  const frames = useRef([]);
  const { camera } = useThree();

  useEffect(() => {
    frames.current.forEach((frame) => frame?.dispose?.());
  }, [photos]);

  return <group>
    {photos.map((photo, i) => {
      const angle=(i/photos.length)*Math.PI*2;
      const base=new Vector3(Math.cos(angle)*8,5.5+Math.sin(i*1.7)*2.2,Math.sin(angle)*8);
      return <PhotoFrame key={photo.id} photo={photo} base={base} angle={angle} active={activePhotoId===photo.id} register={(m)=>frames.current[i]=m} onActivate={()=>onActivate(photo.id)} onHover={onHover} camera={camera} />;
    })}
  </group>;
}

function PhotoFrame({ photo, base, angle, active, register, onActivate, onHover, camera }) {
  const group=useRef();
  const photoTexture=useMemo(()=>null,[photo]);
  const [texture,setTexture]=React.useState(null);
  useEffect(()=>{
    let url=URL.createObjectURL(photo.blob);
    const image=new Image(); image.onload=()=>{const tex=new CanvasTexture(image);tex.colorSpace=SRGBColorSpace;tex.anisotropy=16;tex.minFilter=LinearFilter;setTexture(tex);URL.revokeObjectURL(url);}; image.src=url;
    return ()=>{URL.revokeObjectURL(url);};
  },[photo]);

  useFrame((_,dt)=>{
    if(!group.current)return;
    group.current.lookAt(camera.position);
    const target=active?camera.position.clone().lerp(base,-.08):base;
    group.current.position.lerp(target,.12);
    const scale=active?1.3:1;
    group.current.scale.lerp({x:scale,y:scale,z:scale},.12);
  });

  const w=1.15,h=1.55;
  return <group ref={(m)=>{group.current=m;register(m);}} position={base} onPointerEnter={()=>onHover(photo.id)} onPointerLeave={()=>onHover(null)} onPointerDown={onActivate}>
    <mesh position={[0,0,-.055]}><boxGeometry args={[w+.18,h+.18,.08]} /><meshStandardMaterial color="#d9b75e" metalness={1} roughness={.19} envMapIntensity={2.2} /></mesh>
    {texture&&<mesh position={[0,0,.018]}><planeGeometry args={[w,h]} /><meshBasicMaterial map={texture} toneMapped={true} fog={false} /></mesh>}
    <mesh position={[0,0,.025]}><ringGeometry args={[.96,1.02,32]} /><meshStandardMaterial color="#fff1af" metalness={1} roughness={.12} /></mesh>
  </group>;
}
