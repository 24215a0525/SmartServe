import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, OrbitControls, RoundedBox, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import ThreeCanvasWrapper, { useReducedMotionPref } from './ThreeCanvasWrapper';

function JourneyDiorama({ activeStep = 0, reducedMotion }) {
  const trackerRef = useRef();
  const groupRef = useRef();

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.2, 0.25, 0.6),
        new THREE.Vector3(-0.9, 0.85, -0.4),
        new THREE.Vector3(0.6, 0.7, 0.5),
        new THREE.Vector3(2.0, 0.35, -0.1),
      ]),
    []
  );

  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, 48, 0.045, 10, false), [curve]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.22) * 0.14;
    }
    if (trackerRef.current) {
      const progress = Math.min(1, Math.max(0.05, (activeStep + 0.3) / 6));
      const pos = curve.getPointAt(progress);
      trackerRef.current.position.lerp(pos, 0.08);
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.35, 0]}>
      {/* Warm Cream Stage */}
      <RoundedBox args={[5.8, 0.28, 3.1]} radius={0.12} position={[0, -0.18, 0]} receiveShadow>
        <meshStandardMaterial color="#EFE3D0" roughness={0.85} />
      </RoundedBox>

      {/* Curved Route Path */}
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={activeStep >= 4 ? '#39483C' : '#C8795B'}
          emissive={activeStep >= 4 ? '#39483C' : '#C8795B'}
          emissiveIntensity={0.35}
        />
      </mesh>

      {/* Start Node: Customer Phone / Photo Capture */}
      <Float speed={reducedMotion ? 0 : 1.5} floatIntensity={0.2}>
        <group position={[-2.2, 0.32, 0.6]}>
          <RoundedBox args={[0.55, 0.9, 0.12]} radius={0.05} castShadow>
            <meshStandardMaterial color={activeStep <= 1 ? '#39483C' : '#A8B5A0'} roughness={0.4} />
          </RoundedBox>
          <mesh position={[0, 0.05, 0.07]}>
            <boxGeometry args={[0.42, 0.62, 0.02]} />
            <meshStandardMaterial color="#FAF7F0" emissive="#F4C9A8" emissiveIntensity={activeStep === 1 ? 0.9 : 0.3} />
          </mesh>
        </group>
      </Float>

      {/* Middle Node: AI Matching Hub */}
      <Float speed={reducedMotion ? 0 : 1.8} floatIntensity={0.25}>
        <group position={[-0.1, 0.62, 0.05]}>
          <mesh castShadow>
            <octahedronGeometry args={[0.48, 0]} />
            <meshStandardMaterial
              color={activeStep === 2 || activeStep === 3 ? '#E06E43' : '#C8795B'}
              emissive="#E06E43"
              emissiveIntensity={activeStep === 2 ? 0.65 : 0.2}
              roughness={0.3}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.72, 0.025, 10, 40]} />
            <meshStandardMaterial color="#39483C" />
          </mesh>
        </group>
      </Float>

      {/* Destination Node: Customer Home */}
      <group position={[2.0, 0.36, -0.1]}>
        <RoundedBox args={[0.92, 0.68, 0.82]} radius={0.04} castShadow>
          <meshStandardMaterial color="#FAF3E7" roughness={0.6} />
        </RoundedBox>
        <mesh position={[0, 0.56, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.74, 0.48, 4]} />
          <meshStandardMaterial color="#C8795B" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.02, 0.42]}>
          <boxGeometry args={[0.32, 0.32, 0.04]} />
          <meshStandardMaterial
            color="#FFE29A"
            emissive="#FFB257"
            emissiveIntensity={activeStep >= 4 ? 1.4 : 0.6}
          />
        </mesh>
      </group>

      {/* Moving Professional GPS Beacon */}
      <mesh ref={trackerRef} position={[-2.2, 0.35, 0.6]} castShadow>
        <sphereGeometry args={[0.2, 22, 22]} />
        <meshStandardMaterial color="#39483C" emissive="#6FA374" emissiveIntensity={0.85} />
      </mesh>

      <ContactShadows position={[0, -0.34, 0]} opacity={0.22} scale={7} blur={2} color="#5B4430" />
    </group>
  );
}

export default function HowItWorksScene({ activeStep = 0 }) {
  const reducedMotion = useReducedMotionPref();

  return (
    <ThreeCanvasWrapper
      camera={{ position: [0, 2.0, 5.8], fov: 40 }}
      className="w-full h-[290px] sm:h-[340px]"
    >
      <ambientLight intensity={0.9} color="#FFF6EA" />
      <directionalLight position={[5, 7, 4]} intensity={1.4} color="#FFE8CE" castShadow />
      <pointLight position={[-3, 2, 2]} intensity={0.6} color="#F4C9A8" />
      <JourneyDiorama activeStep={activeStep} reducedMotion={reducedMotion} />
      <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={Math.PI / 3.5} maxPolarAngle={Math.PI / 2.2} />
    </ThreeCanvasWrapper>
  );
}
