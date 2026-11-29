'use client';

import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

function TrustVaultCore({ chainValid }: { chainValid: boolean }) {
  const coreRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const nodesRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.55;
      coreRef.current.rotation.x = Math.sin(t * 0.7) * 0.18;
      coreRef.current.position.y = Math.sin(t * 1.4) * 0.1;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.45;
      ring1Ref.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.5) * 0.15;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.35;
      ring2Ref.current.rotation.y = Math.PI / 4 + Math.cos(t * 0.4) * 0.15;
    }
    if (nodesRef.current) {
      nodesRef.current.rotation.y -= delta * 0.6;
    }
  });

  const primaryColor = chainValid ? '#06B6D4' : '#EF4444';
  const secondaryColor = chainValid ? '#10B981' : '#F59E0B';

  return (
    <group>
      <ambientLight intensity={0.6} />
      <pointLight position={[4, 4, 4]} intensity={2.4} color={primaryColor} />
      <pointLight position={[-4, -3, 3]} intensity={1.8} color={secondaryColor} />

      {/* Central holographic crystal shield core */}
      <mesh ref={coreRef}>
        <octahedronGeometry args={[1.05, 0]} />
        <meshStandardMaterial
          color={primaryColor}
          emissive={primaryColor}
          emissiveIntensity={0.45}
          metalness={0.75}
          roughness={0.18}
          wireframe={false}
          transparent
          opacity={0.88}
        />
      </mesh>

      {/* Wireframe lattice overlay */}
      <mesh rotation={[0.4, 0.5, 0]}>
        <icosahedronGeometry args={[1.28, 0]} />
        <meshBasicMaterial color={secondaryColor} wireframe transparent opacity={0.35} />
      </mesh>

      {/* Orbital Verification Ring 1 */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.72, 0.03, 16, 80]} />
        <meshStandardMaterial color={primaryColor} emissive={primaryColor} emissiveIntensity={0.7} />
      </mesh>

      {/* Orbital Verification Ring 2 */}
      <mesh ref={ring2Ref}>
        <torusGeometry args={[2.05, 0.022, 16, 80]} />
        <meshStandardMaterial color={secondaryColor} emissive={secondaryColor} emissiveIntensity={0.7} />
      </mesh>

      {/* Orbiting verification nodes */}
      <group ref={nodesRef}>
        {[0, 1, 2, 3].map((idx) => {
          const angle = (idx * Math.PI) / 2;
          const x = Math.cos(angle) * 1.85;
          const z = Math.sin(angle) * 1.85;
          const y = idx % 2 === 0 ? 0.35 : -0.35;
          return (
            <mesh key={idx} position={[x, y, z]}>
              <sphereGeometry args={[0.11, 16, 16]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? secondaryColor : primaryColor}
                emissive={idx % 2 === 0 ? secondaryColor : primaryColor}
                emissiveIntensity={1}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

export default function ThreeShieldScene({ chainValid = true }: { chainValid?: boolean }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 5.2], fov: 44 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      style={{ width: '100%', height: '100%' }}
    >
      <TrustVaultCore chainValid={chainValid} />
    </Canvas>
  );
}
