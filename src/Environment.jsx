import React, { useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, PointsMaterial } from 'three';
import { useFrame } from '@react-three/fiber';

export function AuroraSky({ lite }) {
  const meshRef = useRef();
  const material = useMemo(() => ({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new Color('#32bfa4') },
      uColorB: { value: new Color('#665eff') }
    },
    vertexShader: `varying vec3 vWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime; varying vec3 vWorld; float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} void main(){vec3 d=normalize(vWorld); float h=d.y*.5+.5; float bands=sin(d.x*9.+uTime*.08+sin(d.z*5.+uTime*.13))*sin(d.z*7.-uTime*.05); bands=smoothstep(.12,.95,bands)*smoothstep(.05,.8,h); vec3 base=mix(vec3(.018,.035,.09),vec3(.02,.12,.14),h); vec3 aur=mix(vec3(.08,.62,.48),vec3(.42,.28,.95),hash(floor(d.xz*20.))); gl_FragColor=vec4(base+aur*bands*.34,1.);}`
  }), []);

  useFrame((_, delta) => { material.uniforms.uTime.value += delta; });
  return <mesh ref={meshRef} scale={180}><sphereGeometry args={[1, lite ? 32 : 64, lite ? 16 : 32]} /><shaderMaterial {...material} side={DoubleSide} depthWrite={false} /></mesh>;
}

export function StarField({ lite }) {
  const count = lite ? 1200 : 4000;
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 55 + Math.random() * 80;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      p[i*3] = r * Math.sin(phi) * Math.cos(theta);
      p[i*3+1] = Math.abs(r * Math.cos(phi)) + 8;
      p[i*3+2] = r * Math.sin(phi) * Math.sin(theta);
    }
    g.setAttribute('position', new BufferAttribute(p, 3));
    return g;
  }, [count]);
  return <points geometry={geometry} frustumCulled={false}><pointsMaterial color="#dcecff" size={lite ? 0.09 : 0.12} sizeAttenuation transparent opacity={0.85} depthWrite={false} blending={AdditiveBlending} /></points>;
}

export function Snow({ lite }) {
  const count = lite ? 500 : 1400;
  const ref = useRef();
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { p[i*3]=(Math.random()-.5)*80; p[i*3+1]=Math.random()*35; p[i*3+2]=(Math.random()-.5)*80; }
    g.setAttribute('position', new BufferAttribute(p, 3));
    return g;
  }, [count]);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const p = ref.current.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { p[i+1]-=dt*(1.1+(i%7)*.08); p[i]+=Math.sin(p[i+1]*.4+i)*dt*.03; if(p[i+1]<-.5)p[i+1]=30+Math.random()*8; }
    ref.current.geometry.attributes.position.needsUpdate=true;
  });
  return <points ref={ref} geometry={geometry}><pointsMaterial color="#eefcff" size={0.045} sizeAttenuation transparent opacity={0.78} depthWrite={false} /></points>;
}
