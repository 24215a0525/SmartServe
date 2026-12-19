import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, OrbitControls, RoundedBox, Sparkles, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import ThreeCanvasWrapper, { useReducedMotionPref } from './ThreeCanvasWrapper';

function CozyHouse({ reducedMotion }) {
  const houseRef = useRef();
  const ringRef = useRef();
  const innerRingRef = useRef();

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.getElapsedTime();
    if (houseRef.current) {
      houseRef.current.rotation.y = Math.sin(t * 0.25) * 0.14 - 0.35;
      houseRef.current.position.y = Math.sin(t * 0.8) * 0.04;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.18;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.25;
    }
  });

  const hillGeo = useMemo(() => new THREE.CylinderGeometry(2.5, 2.9, 0.45, 48), []);

  return (
    <group position={[0, -0.45, 0]}>
      {/* Warm Landscaped Hill Base */}
      <mesh geometry={hillGeo} position={[0, -0.25, 0]} receiveShadow>
        <meshStandardMaterial color="#B5C4A1" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.44, 0]} receiveShadow>
        <cylinderGeometry args={[2.95, 3.1, 0.15, 48]} />
        <meshStandardMaterial color="#EBDAC4" roughness={0.9} />
      </mesh>

      {/* Main Architectural House */}
      <group ref={houseRef} rotation={[0, -0.35, 0]}>
        {/* Lower Ivory Body */}
        <RoundedBox args={[2.1, 1.25, 1.8]} radius={0.06} smoothness={4} position={[0, 0.62, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#FAF3E7" roughness={0.65} />
        </RoundedBox>

        {/* Second Story Wing */}
        <RoundedBox args={[1.25, 0.85, 1.35]} radius={0.05} smoothness={4} position={[0.35, 1.48, -0.1]} castShadow receiveShadow>
          <meshStandardMaterial color="#F7ECDC" roughness={0.65} />
        </RoundedBox>

        {/* Terracotta Pitched Roof (Main) */}
        <mesh position={[-0.3, 1.52, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[1.38, 0.82, 4]} />
          <meshStandardMaterial color="#C8795B" roughness={0.55} />
        </mesh>

        {/* Terracotta Roof (Upper Wing) */}
        <mesh position={[0.35, 2.22, -0.1]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[1.15, 0.72, 4]} />
          <meshStandardMaterial color="#B66346" roughness={0.55} />
        </mesh>

        {/* Chimney */}
        <RoundedBox args={[0.24, 0.55, 0.24]} radius={0.03} position={[0.72, 2.25, -0.45]} castShadow>
          <meshStandardMaterial color="#8F5744" roughness={0.75} />
        </RoundedBox>

        {/* Deep Olive Front Door */}
        <RoundedBox args={[0.42, 0.78, 0.08]} radius={0.03} position={[-0.35, 0.4, 0.92]}>
          <meshStandardMaterial color="#39483C" roughness={0.5} />
        </RoundedBox>

        {/* Porch Canopy */}
        <RoundedBox args={[0.92, 0.08, 0.46]} radius={0.02} position={[-0.35, 0.95, 1.06]} castShadow>
          <meshStandardMaterial color="#39483C" roughness={0.55} />
        </RoundedBox>

        {/* Warm Glowing Windows (Front + Side + Upper) */}
        {[
          [0.45, 0.68, 0.92, 0.55, 0.5],
          [0.35, 1.52, 0.6, 0.5, 0.42],
          [-1.06, 0.68, 0.2, 0.08, 0.45, true],
          [1.06, 0.68, -0.1, 0.08, 0.45, true],
        ].map(([x, y, z, w, h, side], idx) => (
          <mesh key={idx} position={[x, y, z]}>
            <boxGeometry args={side ? [w, h, 0.52] : [w, h, 0.06]} />
            <meshStandardMaterial
              color="#FFE2AD"
              emissive="#FFB257"
              emissiveIntensity={1.25}
              roughness={0.2}
            />
          </mesh>
        ))}

        {/* Stylized Trees around the House */}
        {[
          [-1.65, 0.42, 0.75, 0.44, '#5E7454'],
          [1.62, 0.52, 0.6, 0.48, '#4E6548'],
          [-1.45, 0.48, -1.05, 0.4, '#6E8361'],
          [1.48, 0.4, -1.05, 0.36, '#7C926F'],
        ].map(([x, y, z, r, col], idx) => (
          <group key={idx} position={[x, 0, z]}>
            <mesh position={[0, 0.2, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.1, 0.42, 10]} />
              <meshStandardMaterial color="#705645" roughness={0.9} />
            </mesh>
            <mesh position={[0, y + 0.15, 0]} castShadow>
              <sphereGeometry args={[r, 20, 20]} />
              <meshStandardMaterial color={col} roughness={0.78} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Glowing Orbital Service Rings */}
      <mesh ref={ringRef} position={[0, 0.85, 0]} rotation={[Math.PI / 2.35, 0.18, 0]}>
        <torusGeometry args={[2.55, 0.025, 16, 100]} />
        <meshStandardMaterial color="#F6AA68" emissive="#F08A4B" emissiveIntensity={1.4} roughness={0.2} />
      </mesh>
      <mesh ref={innerRingRef} position={[0, 1.05, 0]} rotation={[Math.PI / 2.1, -0.22, 0]}>
        <torusGeometry args={[2.18, 0.015, 12, 90]} />
        <meshStandardMaterial color="#FFE3BE" emissive="#FFB870" emissiveIntensity={0.9} />
      </mesh>

      {/* Floating Service Beacon Orbs */}
      <Float speed={reducedMotion ? 0 : 1.8} rotationIntensity={0.2} floatIntensity={0.4}>
        <mesh position={[-2.15, 1.45, 0.7]}>
          <sphereGeometry args={[0.11, 20, 20]} />
          <meshStandardMaterial color="#E06E43" emissive="#E06E43" emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[2.2, 1.65, -0.35]}>
          <sphereGeometry args={[0.1, 20, 20]} />
          <meshStandardMaterial color="#39483C" emissive="#769478" emissiveIntensity={0.4} />
        </mesh>
      </Float>

      {!reducedMotion && (
        <Sparkles count={28} scale={[5.5, 3.2, 5.5]} position={[0, 1.3, 0]} size={2.4} speed={0.35} color="#FFD699" />
      )}

      <ContactShadows position={[0, -0.46, 0]} opacity={0.26} scale={8} blur={2.4} far={3} color="#5B4430" />
    </group>
  );
}

export default function HeroHomeScene() {
  const reducedMotion = useReducedMotionPref();

  return (
    <ThreeCanvasWrapper
      camera={{ position: [0.2, 2.35, 6.2], fov: 40 }}
      className="w-full h-[360px] sm:h-[430px] lg:h-[490px]"
      fallback={
        <div className="w-full h-full rounded-3xl bg-gradient-to-br from-peach/60 via-cream to-sage-soft/60 flex items-center justify-center p-8 text-center">
          <div>
            <p className="font-display font-bold text-xl text-olive">SmartServe 3D Home Studio</p>
            <p className="text-sm text-warm-muted mt-1">Warm, reliable home services powered by AI matching.</p>
          </div>
        </div>
      }
    >
      <ambientLight intensity={0.85} color="#FFF4E4" />
      <directionalLight
        position={[5, 8, 5]}
        intensity={1.55}
        color="#FFEAD0"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-3.5, 2.5, 3]} intensity={0.8} color="#F4C9A8" />
      <pointLight position={[0, 1.2, 2.2]} intensity={0.6} color="#FFB870" />

      <CozyHouse reducedMotion={reducedMotion} />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.55}
        minPolarAngle={Math.PI / 3.4}
        maxPolarAngle={Math.PI / 2.25}
      />
    </ThreeCanvasWrapper>
  );
}
