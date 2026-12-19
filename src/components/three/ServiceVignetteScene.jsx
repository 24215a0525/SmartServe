import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, RoundedBox, ContactShadows } from '@react-three/drei';
import ThreeCanvasWrapper, { useReducedMotionPref } from './ThreeCanvasWrapper';

function ServiceModel({ slug, reducedMotion }) {
  const groupRef = useRef();
  const spinRef = useRef();

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.6) * 0.35;
    }
    if (spinRef.current) {
      spinRef.current.rotation.z = t * 2.6;
    }
  });

  return (
    <Float speed={reducedMotion ? 0 : 1.6} rotationIntensity={0.18} floatIntensity={0.35}>
      <group ref={groupRef} position={[0, 0.1, 0]}>
        {slug === 'electrical' && (
          <group>
            {/* Glowing Smart Bulb + Panel */}
            <RoundedBox args={[1.45, 1.75, 0.32]} radius={0.12} position={[0, 0, -0.35]} castShadow>
              <meshStandardMaterial color="#F3EBDD" roughness={0.5} />
            </RoundedBox>
            <mesh position={[0, 0.35, 0.15]} castShadow>
              <sphereGeometry args={[0.45, 28, 28]} />
              <meshStandardMaterial color="#FFE29A" emissive="#FFA63B" emissiveIntensity={1.15} roughness={0.2} />
            </mesh>
            <mesh position={[0, -0.18, 0.15]} castShadow>
              <cylinderGeometry args={[0.2, 0.16, 0.32, 20]} />
              <meshStandardMaterial color="#39483C" metalness={0.4} roughness={0.4} />
            </mesh>
            <RoundedBox args={[0.28, 0.45, 0.12]} radius={0.04} position={[-0.45, -0.45, -0.12]}>
              <meshStandardMaterial color="#C8795B" roughness={0.4} />
            </RoundedBox>
          </group>
        )}

        {slug === 'plumbing' && (
          <group>
            {/* Copper/Olive Pipe Elbow + Valve + Water Droplets */}
            <mesh position={[-0.35, 0.15, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 1.25, 24]} />
              <meshStandardMaterial color="#39483C" metalness={0.35} roughness={0.4} />
            </mesh>
            <mesh position={[0.25, -0.25, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 0.9, 24]} />
              <meshStandardMaterial color="#C8795B" metalness={0.45} roughness={0.35} />
            </mesh>
            <mesh position={[-0.35, 0.56, 0]} castShadow>
              <torusGeometry args={[0.28, 0.07, 14, 30]} />
              <meshStandardMaterial color="#E06E43" roughness={0.35} />
            </mesh>
            <mesh position={[0.25, -0.92, 0]}>
              <sphereGeometry args={[0.16, 18, 18]} />
              <meshStandardMaterial color="#7BC4D4" emissive="#55A9BE" emissiveIntensity={0.35} roughness={0.15} />
            </mesh>
          </group>
        )}

        {slug === 'cleaning' && (
          <group>
            {/* Bucket + Broom */}
            <mesh position={[-0.35, -0.25, 0]} castShadow>
              <cylinderGeometry args={[0.52, 0.38, 0.95, 28]} />
              <meshStandardMaterial color="#A8B5A0" roughness={0.45} />
            </mesh>
            <group position={[0.45, 0.1, 0]} rotation={[0, 0, -0.22]}>
              <mesh position={[0, 0.45, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.06, 1.45, 16]} />
                <meshStandardMaterial color="#C8795B" roughness={0.6} />
              </mesh>
              <RoundedBox args={[0.68, 0.38, 0.22]} radius={0.05} position={[0, -0.35, 0]} castShadow>
                <meshStandardMaterial color="#E8B878" roughness={0.75} />
              </RoundedBox>
            </group>
          </group>
        )}

        {slug === 'painting' && (
          <group>
            {/* Paint Bucket + Roller */}
            <mesh position={[0.38, -0.25, 0]} castShadow>
              <cylinderGeometry args={[0.48, 0.44, 0.9, 28]} />
              <meshStandardMaterial color="#F3EBDD" roughness={0.45} />
            </mesh>
            <mesh position={[0.38, 0.22, 0]}>
              <cylinderGeometry args={[0.45, 0.45, 0.06, 28]} />
              <meshStandardMaterial color="#E06E43" roughness={0.25} />
            </mesh>
            <group position={[-0.38, 0.25, 0.1]} rotation={[0, 0, 0.2]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.24, 0.24, 0.88, 24]} />
                <meshStandardMaterial color="#F4C9A8" roughness={0.6} />
              </mesh>
              <mesh position={[0, -0.58, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.07, 0.72, 16]} />
                <meshStandardMaterial color="#39483C" roughness={0.5} />
              </mesh>
            </group>
          </group>
        )}

        {slug === 'carpentry' && (
          <group>
            {/* Wooden Table Block + Mallet */}
            <RoundedBox args={[1.45, 0.22, 0.95]} radius={0.05} position={[0, 0.1, 0]} castShadow>
              <meshStandardMaterial color="#C88B5B" roughness={0.65} />
            </RoundedBox>
            {[
              [-0.55, -0.35, 0.34],
              [0.55, -0.35, 0.34],
              [-0.55, -0.35, -0.34],
              [0.55, -0.35, -0.34],
            ].map(([x, y, z], i) => (
              <mesh key={i} position={[x, y, z]} castShadow>
                <boxGeometry args={[0.14, 0.85, 0.14]} />
                <meshStandardMaterial color="#9D673E" roughness={0.75} />
              </mesh>
            ))}
            <group position={[0.15, 0.45, 0.15]} rotation={[0.2, 0.3, -0.4]}>
              <RoundedBox args={[0.56, 0.28, 0.28]} radius={0.05} position={[0, 0.2, 0]} castShadow>
                <meshStandardMaterial color="#39483C" roughness={0.5} />
              </RoundedBox>
              <mesh position={[0, -0.22, 0]} castShadow>
                <cylinderGeometry args={[0.05, 0.05, 0.65, 14]} />
                <meshStandardMaterial color="#E2B484" roughness={0.6} />
              </mesh>
            </group>
          </group>
        )}

        {(slug === 'appliance-repair' || !['electrical', 'plumbing', 'cleaning', 'painting', 'carpentry'].includes(slug)) && (
          <group>
            {/* Smart AC / Washer Appliance with Spinning Fan */}
            <RoundedBox args={[1.55, 1.35, 0.72]} radius={0.12} position={[0, 0, 0]} castShadow>
              <meshStandardMaterial color="#FAF3E7" roughness={0.45} />
            </RoundedBox>
            <mesh position={[0, -0.05, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.42, 0.42, 0.06, 28]} />
              <meshStandardMaterial color="#39483C" roughness={0.35} />
            </mesh>
            <group ref={spinRef} position={[0, -0.05, 0.42]}>
              <RoundedBox args={[0.62, 0.1, 0.04]} radius={0.02}>
                <meshStandardMaterial color="#F4C9A8" />
              </RoundedBox>
              <RoundedBox args={[0.1, 0.62, 0.04]} radius={0.02}>
                <meshStandardMaterial color="#F4C9A8" />
              </RoundedBox>
            </group>
          </group>
        )}
      </group>
    </Float>
  );
}

export default function ServiceVignetteScene({ serviceSlug = 'electrical' }) {
  const reducedMotion = useReducedMotionPref();

  return (
    <ThreeCanvasWrapper
      camera={{ position: [0, 0.85, 4.1], fov: 38 }}
      className="w-full h-[260px] sm:h-[300px]"
    >
      <ambientLight intensity={0.9} color="#FFF6EA" />
      <directionalLight position={[4, 6, 4]} intensity={1.35} color="#FFE7CC" castShadow />
      <pointLight position={[-3, 2, 2]} intensity={0.65} color="#F4C9A8" />
      <ServiceModel slug={serviceSlug} reducedMotion={reducedMotion} />
      <ContactShadows position={[0, -1.05, 0]} opacity={0.22} scale={4.5} blur={2.2} color="#5B4430" />
    </ThreeCanvasWrapper>
  );
}
