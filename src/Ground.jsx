import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';

export default function Ground() {
  const ring=useRef();
  useFrame(({clock})=>{if(ring.current)ring.current.material.opacity=.12+Math.sin(clock.elapsedTime*1.2)*.05;});
  return <group>
    <mesh position={[0,-.16,0]} rotation={[0,0,0]} receiveShadow><cylinderGeometry args={[42,48,.3,64]} /><meshStandardMaterial color="#91a6ac" roughness=.92 metalness=.02 /></mesh>
    <mesh ref={ring} position={[0,-.01,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[4.8,6.2,80]} /><meshBasicMaterial color="#66cfb8" transparent opacity=.16 /></mesh>
  </group>;
}
