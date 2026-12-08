import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Shape } from 'three';

export default function ChristmasTree({ settings, explode, mode, energy, lite }) {
  const pointsRef = useRef();
  const starRef = useRef();
  const count = lite ? Math.min(settings.particles, 3000) : settings.particles;
  const particles = useMemo(() => {
    const geometry = new BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const palette = [new Color(settings.mainColor), new Color(settings.accent), new Color('#fff9df'), new Color('#78c8df')];
    for (let i = 0; i < count; i++) {
      const y = Math.random() * 15;
      const radius = (1 - y / 15) * 6 * Math.sqrt(Math.random());
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
      seeds[i] = Math.random() * 10;
      const value = Math.random();
      const colorIndex = value < 0.62 ? 0 : value < 0.8 ? 1 : value < 0.92 ? 2 : 3;
      const color = palette[colorIndex];
      colors[i * 3] = color.r; colors[i * 3 + 1] = color.g; colors[i * 3 + 2] = color.b;
    }
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    geometry.setAttribute('aSeed', new BufferAttribute(seeds, 1));
    return geometry;
  }, [count, settings.mainColor, settings.accent]);
  const decorations = useMemo(() => {
    const create = (amount, minY, maxY, maxRadius) => Array.from({ length: amount }, () => {
      const y = minY + Math.random() * (maxY - minY);
      const radius = (1 - y / 15) * maxRadius;
      const angle = Math.random() * Math.PI * 2;
      return [Math.cos(angle) * radius, y, Math.sin(angle) * radius, angle];
    });
    return { gifts: create(settings.gifts, 0, 12.5, 5.7), balls: create(settings.balls, 1, 13, 5.8) };
  }, [settings.gifts, settings.balls]);
  const starShape = useMemo(() => {
    const shape = new Shape();
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 ? 0.31 : 0.72;
      const angle = i * Math.PI / 5 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }, []);

  useFrame(({ clock }, delta) => {
    if (!pointsRef.current) return;
    const positions = pointsRef.current.geometry.attributes.position.array;
    const seeds = pointsRef.current.geometry.attributes.aSeed.array;
    const color = pointsRef.current.geometry.attributes.color.array;
    for (let i = 0; i < count; i++) {
      const pulse = 0.87 + 0.13 * Math.sin(clock.elapsedTime * 2.4 + seeds[i]);
      const energyScale = 1 + energy * 0.28;
      const base = i * 3;
      const spread = explode.current ? 1.5 : 1;
      const height = positions[base + 1];
      const angle = seeds[i] + clock.elapsedTime * 0.2;
      const radius = (1 - height / 15) * 6 * spread;
      positions[base] = Math.cos(angle) * radius;
      positions[base + 2] = Math.sin(angle) * radius;
      color[base] = color[base] * pulse * energyScale;
      color[base + 1] = color[base + 1] * pulse * energyScale;
      color[base + 2] = color[base + 2] * pulse * energyScale;
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
    pointsRef.current.geometry.attributes.color.needsUpdate = true;
    pointsRef.current.rotation.y += delta * 0.035;
    pointsRef.current.scale.setScalar(mode === 'float' ? 0.92 : 1);
    if (starRef.current) { starRef.current.rotation.y += delta * 0.8; starRef.current.scale.setScalar(1 + energy * 0.28); }
  });

  return <group>
    <mesh position={[0, 7.5, 0]}><cylinderGeometry args={[0.18, 0.42, 15, 16]} /><meshStandardMaterial color="#3b2a1f" roughness={0.55} /></mesh>
    <points ref={pointsRef} geometry={particles} frustumCulled={false}><pointsMaterial vertexColors size={lite ? 0.065 : 0.085} sizeAttenuation transparent opacity={0.9} depthWrite={false} blending={AdditiveBlending} /></points>
    <group>{decorations.gifts.map((position, index) => <group key={`gift-${index}`} position={position.slice(0, 3)} rotation={[0, position[3], 0]}><mesh scale={[0.28, 0.28, 0.28]}><boxGeometry /><meshStandardMaterial color={index % 3 ? '#b98a32' : settings.accent} metalness={0.86} roughness={0.22} /></mesh></group>)}</group>
    <group>{decorations.balls.map((position, index) => <mesh key={`ball-${index}`} position={position.slice(0, 3)}><sphereGeometry args={[0.16, 12, 8]} /><meshPhysicalMaterial color={index % 4 ? settings.accent : '#d7b45b'} metalness={0.28} roughness={0.12} clearcoat={1} /></mesh>)}</group>
    <group ref={starRef} position={[0, 15.15, 0]}>
      <mesh><extrudeGeometry args={[starShape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2 }]} /><meshStandardMaterial color="#ffd76a" emissive="#ffad32" emissiveIntensity={1.2 + energy * 3} metalness={0.72} roughness={0.18} /></mesh>
      <pointLight intensity={2 + energy * 8} distance={12} color="#ffd67a" />
    </group>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[3.8, 4.55, 64]} /><meshBasicMaterial color="#81e0cf" transparent opacity={0.22 + energy * 0.35} side={DoubleSide} blending={AdditiveBlending} /></mesh>
  </group>;
}
