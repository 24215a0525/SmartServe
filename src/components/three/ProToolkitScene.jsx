import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, RoundedBox, ContactShadows } from '@react-three/drei';
import ThreeCanvasWrapper, { useReducedMotionPref } from './ThreeCanvasWrapper';

function ToolkitModel({ reducedMotion }) {
  const ref = useRef();

  useFrame((state) => {
    if (reducedMotion || !ref.current) return;
    ref.current.rotation.y = Math.sin(state.clock.getElapsedTime() * 0.45) * 0.28;
  });

  return (
    <Float speed={reducedMotion ? 0 : 1.5} floatIntensity={0.3}>
      <group ref={ref} position={[0, -0.05, 0]}>
        {/* Olive Toolbox */}
        <RoundedBox args={[1.6, 0.85, 0.92]} radius={0.08} position={[0, -0.15, 0]} castShadow>
          <meshStandardMaterial color="#39483C" roughness={0.45} />
        </RoundedBox>
        <RoundedBox args={[1.66, 0.18, 0.98]} radius={0.05} position={[0, 0.28, 0]} castShadow>
          <meshStandardMaterial color="#C8795B" roughness={0.45} />
        </RoundedBox>
        {/* Handle */}
        <mesh position={[0, 0.52, 0]} castShadow>
          <torusGeometry args={[0.28, 0.05, 12, 24, Math.PI]} />
          <meshStandardMaterial color="#FAF3E7" metalness={0.3} roughness={0.3} />
        </mesh>
        {/* Floating Verification Badge */}
        <mesh position={[0.92, 0.58, 0.32]} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.1, 24]} />
          <meshStandardMaterial color="#E06E43" emissive="#C8795B" emissiveIntensity={0.3} />
        </mesh>
      </group>
    </Float>
  );
}

export default function ProToolkitScene() {
  const reducedMotion = useReducedMotionPref();
  return (
    <ThreeCanvasWrapper camera={{ position: [0, 1.1, 4.2], fov: 38 }} className="w-full h-[240px]">
      <ambientLight intensity={0.95} color="#FFF6EA" />
      <directionalLight position={[4, 6, 4]} intensity={1.35} color="#FFE8CE" castShadow />
      <ToolkitModel reducedMotion={reducedMotion} />
      <ContactShadows position={[0, -0.95, 0]} opacity={0.22} scale={4.2} blur={2} color="#5B4430" />
    </ThreeCanvasWrapper>
  );
}
