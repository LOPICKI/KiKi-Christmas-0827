import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, SRGBColorSpace } from 'three';

export function createGlowTexture() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'rgba(255,235,170,1)'); gradient.addColorStop(.15,'rgba(255,210,110,.9)'); gradient.addColorStop(.4,'rgba(255,170,60,.25)'); gradient.addColorStop(1,'rgba(255,150,40,0)');
  ctx.fillStyle=gradient; ctx.fillRect(0,0,128,128);
  const texture=new CanvasTexture(canvas); texture.colorSpace=SRGBColorSpace; return texture;
}

export default function ChristmasTree({ settings, explode, mode, energy, lite, focusedPhoto }) {
  const pointsRef = useRef();
  const starRef = useRef();
  const giftsRef = useRef();
  const ballsRef = useRef();
  const count = lite ? Math.min(settings.particles, 3000) : settings.particles;

  const particles = useMemo(() => {
    const g = new BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const palette = [new Color(settings.mainColor), new Color('#c42f3e'), new Color('#fff9df'), new Color('#78c8df')];
    const weights=[.62,.18,.12,.08];
    for(let i=0;i<count;i++){
      const y=Math.random()*15;
      const radius=(1-y/15)*6*Math.sqrt(Math.random());
      const a=Math.random()*Math.PI*2;
      positions[i*3]=Math.cos(a)*radius; positions[i*3+1]=y; positions[i*3+2]=Math.sin(a)*radius;
      seeds[i]=Math.random()*10;
      let r=Math.random(), index=0;
      if(r>weights[0]&&r<=weights[0]+weights[1])index=1;
      else if(r>weights[0]+weights[1]&&r<=weights[0]+weights[1]+weights[2])index=2;
      else if(r>weights[0]+weights[1]+weights[2])index=3;
      const c=palette[index]; colors[i*3]=c.r; colors[i*3+1]=c.g; colors[i*3+2]=c.b;
    }
    g.setAttribute('position',new BufferAttribute(positions,3)); g.setAttribute('color',new BufferAttribute(colors,3)); g.setAttribute('seed',new BufferAttribute(seeds,1));
    return g;
  },[count,settings.mainColor]);

  const decorationTransforms=useMemo(()=>{
    const gifts=[]; for(let i=0;i<settings.gifts;i++){const y=Math.random()*12.5;const r=(1-y/15)*5.7;const a=Math.random()*Math.PI*2;gifts.push([Math.cos(a)*r,y,Math.sin(a)*r,a]);}
    const balls=[]; for(let i=0;i<settings.balls;i++){const y=1+Math.random()*12;const r=(1-y/15)*5.8;const a=Math.random()*Math.PI*2;balls.push([Math.cos(a)*r,y,Math.sin(a)*r,a]);}
    return {gifts,balls};
  },[settings.gifts,settings.balls]);

  useFrame(({clock},delta)=>{
    if(pointsRef.current){
      pointsRef.current.rotation.y+=delta*.035;
      pointsRef.current.scale.setScalar(1+(mode==='float'?-.08:0)+energy*.04+(explode?.current?1.28:0));
      pointsRef.current.material.opacity=.72+energy*.28;
    }
    if(starRef.current){ starRef.current.rotation.y+=delta*.8; starRef.current.scale.setScalar(1+energy*.28); }
  });

  const starShape=useMemo(()=>{const s=[];for(let i=0;i<10;i++){const r=i%2?0.28:0.72;const a=i*Math.PI/5-Math.PI/2;s.push(r*Math.cos(a),r*Math.sin(a));}return s;},[]);

  return <group>
    <mesh position={[0,7.5,0]} rotation={[0,0,0]}><cylinderGeometry args={[.18,.42,15,16]} /><meshStandardMaterial color="#3b2a1f" roughness=.55 /></mesh>
    <points ref={pointsRef} geometry={particles} frustumCulled={false}><pointsMaterial vertexColors size={lite?0.065:0.085} sizeAttenuation transparent opacity=.9 depthWrite={false} blending={AdditiveBlending} /></points>

    <mesh ref={giftsRef} position={[0,0,0]}>{decorationTransforms.gifts.map((p,i)=><group key={i} position={p.slice(0,3)} rotation={[0,p[3],0]}><mesh scale={[.28,.28,.28]}><boxGeometry /><meshStandardMaterial color={i%3?'#b98a32':'#8d1f2e'} metalness={.86} roughness={.22}/></mesh></group>)}</mesh>

    <mesh ref={ballsRef}>{decorationTransforms.balls.map((p,i)=><mesh key={i} position={p.slice(0,3)}><sphereGeometry args={[.16,12,8]} /><meshPhysicalMaterial color={i%4?'#c52d42':'#d7b45b'} metalness={.18} roughness={.08} transmission={.18} clearcoat={1} /></mesh>)}</mesh>

    <group ref={starRef} position={[0,15.15,0]}>
      <mesh><shapeGeometry args={[undefined]} /><meshStandardMaterial /></mesh>
      <mesh><extrudeGeometry args={[{depth:.08,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2},]} /><meshStandardMaterial /></mesh>
      <mesh scale={.72} rotation={[0,0,0]}><octahedronGeometry args={[.74,0]} /><meshStandardMaterial color="#ffd76a" emissive="#ffad32" emissiveIntensity={1.2+energy*3} metalness=.72 roughness=.18 /></mesh>
      <pointLight intensity={2+energy*8} distance={12} color="#ffd67a" />
    </group>

    <mesh rotation={[0,0,0]} position={[0,0.02,0]}><ringGeometry args={[3.8,4.55,64]} /><meshBasicMaterial color="#81e0cf" transparent opacity={.22+energy*.35} side={DoubleSide} blending={AdditiveBlending} /></mesh>
  </group>;
}
