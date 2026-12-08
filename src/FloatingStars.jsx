import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export function FloatingStars({ active }) {
  const ref=useRef();
  const positions=useMemo(()=>{const p=new Float32Array(180*3);for(let i=0;i<180;i++){const r=10+Math.random()*18;const a=Math.random()*Math.PI*2;const y=(Math.random()-.5)*18;p[i*3]=Math.cos(a)*r;p[i*3+1]=y;p[i*3+2]=Math.sin(a)*r;}return p;},[]);
  useFrame(({clock},dt)=>{if(ref.current)ref.current.rotation.y=clock.elapsedTime*.025;});
  return <points ref={ref} visible={active}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]} /></bufferGeometry><pointsMaterial color="#dce8ff" size=.14 transparent opacity=.9 depthWrite={false} /></points>;
}
