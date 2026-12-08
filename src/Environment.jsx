import React, { useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide } from 'three';
import { useFrame } from '@react-three/fiber';

export function AuroraSky({ lite }) {
  const material = useMemo(() => ({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec3 vWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime; varying vec3 vWorld; float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} void main(){vec3 d=normalize(vWorld); float h=d.y*.5+.5; float bands=sin(d.x*9.+uTime*.08+sin(d.z*5.+uTime*.13))*sin(d.z*7.-uTime*.05); bands=smoothstep(.12,.95,bands)*smoothstep(.05,.8,h); vec3 base=mix(vec3(.018,.035,.09),vec3(.02,.12,.14),h); vec3 aur=mix(vec3(.08,.62,.48),vec3(.42,.28,.95),hash(floor(d.xz*20.))); gl_FragColor=vec4(base+aur*bands*.34,1.);}`
  }), []);
  useFrame((_, delta) => { material.uniforms.uTime.value += delta; });
  return <mesh scale={180}><sphereGeometry args={[1, lite ? 32 : 64, lite ? 16 : 32]} /><shaderMaterial {...material} side={DoubleSide} depthWrite={false} /></mesh>;
}

export function StarField({ lite }) {
  const count = lite ? 1200 : 4000;
  const geometry = useMemo(() => {
    const result = new BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const radius = 55 + Math.random() * 80;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(radius * Math.cos(phi)) + 8;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    result.setAttribute('position', new BufferAttribute(positions, 3));
    return result;
  }, [count]);
  return <points geometry={geometry} frustumCulled={false}><pointsMaterial color="#dcecff" size={lite ? 0.09 : 0.12} sizeAttenuation transparent opacity={0.85} depthWrite={false} blending={AdditiveBlending} /></points>;
}

export function Snow({ lite }) {
  const count = lite ? 500 : 1400;
  const ref = useRef();
  const geometry = useMemo(() => {
    const result = new BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { positions[i * 3] = (Math.random() - 0.5) * 80; positions[i * 3 + 1] = Math.random() * 35; positions[i * 3 + 2] = (Math.random() - 0.5) * 80; }
    result.setAttribute('position', new BufferAttribute(positions, 3));
    return result;
  }, [count]);
  useFrame((_, delta) => {
    if (!ref.current) return;
    const positions = ref.current.geometry.attributes.position.array;
    for (let i = 0; i < positions.length; i += 3) {
      positions[i + 1] -= delta * (1.1 + (i % 7) * 0.08);
      positions[i] += Math.sin(positions[i + 1] * 0.4 + i) * delta * 0.03;
      if (positions[i + 1] < -0.5) positions[i + 1] = 30 + Math.random() * 8;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });
  return <points ref={ref} geometry={geometry}><pointsMaterial color="#eefcff" size={0.045} sizeAttenuation transparent opacity={0.78} depthWrite={false} /></points>;
}
