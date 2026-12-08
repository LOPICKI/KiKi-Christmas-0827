import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, LinearFilter, SRGBColorSpace, Vector3 } from 'three';

export default function PhotoFrames({ photos, activePhotoId, onActivate, onHover }) {
  const { camera } = useThree();
  return <group>
    {photos.map((photo, index) => {
      const angle = (index / Math.max(photos.length, 1)) * Math.PI * 2;
      const base = new Vector3(Math.cos(angle) * 8, 5.5 + Math.sin(index * 1.7) * 2.2, Math.sin(angle) * 8);
      return <PhotoFrame key={photo.id} photo={photo} base={base} active={activePhotoId === photo.id} onActivate={() => onActivate(photo.id)} onHover={onHover} camera={camera} />;
    })}
  </group>;
}

function PhotoFrame({ photo, base, active, onActivate, onHover, camera }) {
  const group = useRef();
  const [texture, setTexture] = useState(null);
  useEffect(() => {
    let objectUrl;
    let disposed = false;
    const image = new Image();
    objectUrl = URL.createObjectURL(photo.blob);
    image.onload = () => {
      if (disposed) return;
      const next = new CanvasTexture(image);
      next.colorSpace = SRGBColorSpace;
      next.anisotropy = 16;
      next.minFilter = LinearFilter;
      setTexture(next);
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => URL.revokeObjectURL(objectUrl);
    image.src = objectUrl;
    return () => { disposed = true; URL.revokeObjectURL(objectUrl); setTexture((old) => { old?.dispose(); return null; }); };
  }, [photo]);
  useFrame(() => {
    if (!group.current) return;
    group.current.lookAt(camera.position);
    const target = active ? camera.position.clone().add(camera.getWorldDirection(new Vector3()).multiplyScalar(5)) : base;
    group.current.position.lerp(target, 0.12);
    const scale = active ? 1.3 : 1;
    group.current.scale.lerp(new Vector3(scale, scale, scale), 0.12);
  });
  const width = 1.15;
  const height = 1.55;
  return <group ref={group} position={base} onPointerEnter={() => onHover(photo.id)} onPointerLeave={() => onHover(null)} onPointerDown={onActivate}>
    <mesh position={[0, 0, -0.055]}><boxGeometry args={[width + 0.18, height + 0.18, 0.08]} /><meshStandardMaterial color="#d9b75e" metalness={1} roughness={0.2} envMapIntensity={2.2} /></mesh>
    {texture && <mesh position={[0, 0, 0.018]}><planeGeometry args={[width, height]} /><meshBasicMaterial map={texture} toneMapped={false} fog={false} /></mesh>}
    <mesh position={[0, 0, 0.025]}><ringGeometry args={[0.96, 1.02, 32]} /><meshStandardMaterial color="#fff1af" metalness={1} roughness={0.12} /></mesh>
  </group>;
}
