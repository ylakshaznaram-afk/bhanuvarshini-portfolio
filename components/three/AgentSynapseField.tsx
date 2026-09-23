'use client';

import * as React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import {
  useCanvasMeasureKick,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from './pointer';

interface AgentSynapseFieldProps {
  className?: string;
  variant?: 'dark' | 'light';
  activeNodeIndex?: number;
  onSelectNode?: (index: number) => void;
}

const PALETTES = {
  dark: {
    planner: '#00f2fe',
    retriever: '#10b981',
    engine: '#a855f7',
    wire: '#38bdf8',
    curve: '#38bdf8',
    particle: '#38bdf8',
  },
  light: {
    planner: '#0d9488',
    retriever: '#059669',
    engine: '#7c3aed',
    wire: '#1f4d3d',
    curve: '#1f4d3d',
    particle: '#1f4d3d',
  },
} as const;

function SynapseScene({
  variant = 'dark',
  activeNodeIndex,
  onSelectNode,
}: {
  variant: 'dark' | 'light';
  activeNodeIndex?: number;
  onSelectNode?: (index: number) => void;
}) {
  const palette = PALETTES[variant];
  const groupRef = React.useRef<THREE.Group>(null);
  
  // Nodes refs
  const plannerMeshRef = React.useRef<THREE.Mesh>(null);
  const retrieverMeshRef = React.useRef<THREE.Mesh>(null);
  const engineMeshRef = React.useRef<THREE.Mesh>(null);
  const particlesRef = React.useRef<THREE.Points>(null);

  // Synaptic curves connecting nodes and cascading downward
  const curvePoints = React.useMemo(() => {
    // 3 Nodes positions
    const p1 = new THREE.Vector3(-2.8, 0.4, 0);
    const p2 = new THREE.Vector3(0, -0.3, 0.4);
    const p3 = new THREE.Vector3(2.8, 0.3, 0);
    const pBottom = new THREE.Vector3(0, -2.5, 0.8);

    const curve1 = new THREE.QuadraticBezierCurve3(
      p1,
      new THREE.Vector3(-1.4, 1.1, 0.5),
      p2
    );
    const curve2 = new THREE.QuadraticBezierCurve3(
      p2,
      new THREE.Vector3(1.4, 1.0, 0.5),
      p3
    );
    const curveDown = new THREE.QuadraticBezierCurve3(
      p2,
      new THREE.Vector3(0, -1.2, 1.2),
      pBottom
    );

    const pts1 = curve1.getPoints(36);
    const pts2 = curve2.getPoints(36);
    const ptsDown = curveDown.getPoints(36);

    const geo1 = new THREE.BufferGeometry().setFromPoints(pts1);
    const geo2 = new THREE.BufferGeometry().setFromPoints(pts2);
    const geoDown = new THREE.BufferGeometry().setFromPoints(ptsDown);

    return { geo1, geo2, geoDown, curve1, curve2, curveDown };
  }, []);

  // Flowing data packets along the curves
  const particleCount = 48;
  const { particleGeo, particleProgress } = React.useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(particleCount * 3);
    const progress = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      progress[i] = i / particleCount;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { particleGeo: geo, particleProgress: progress };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const group = groupRef.current;
    if (!group) return;

    // Mouse tilt tracking
    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, viewportPointer.x * 0.3, 0.05);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, -viewportPointer.y * 0.25, 0.05);

    // Node 1: Planner (Icosahedron)
    if (plannerMeshRef.current) {
      plannerMeshRef.current.rotation.x += delta * 0.6;
      plannerMeshRef.current.rotation.y += delta * 0.8;
      const pulse = 1 + Math.sin(time * 2.2) * 0.06;
      plannerMeshRef.current.scale.setScalar(pulse * (activeNodeIndex === 0 ? 1.25 : 1));
    }

    // Node 2: Retriever (Octahedron)
    if (retrieverMeshRef.current) {
      retrieverMeshRef.current.rotation.y += delta * 0.7;
      retrieverMeshRef.current.rotation.z += delta * 0.5;
      const pulse = 1 + Math.cos(time * 2.4) * 0.06;
      retrieverMeshRef.current.scale.setScalar(pulse * (activeNodeIndex === 1 ? 1.25 : 1));
    }

    // Node 3: Engine (Torus)
    if (engineMeshRef.current) {
      engineMeshRef.current.rotation.x += delta * 0.9;
      engineMeshRef.current.rotation.y += delta * 0.4;
      const pulse = 1 + Math.sin(time * 2.6) * 0.06;
      engineMeshRef.current.scale.setScalar(pulse * (activeNodeIndex === 2 ? 1.25 : 1));
    }

    // Update flowing particles along synaptic curves
    if (particlesRef.current) {
      const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        particleProgress[i] = (particleProgress[i] + delta * 0.35) % 1;
        const p = particleProgress[i];
        let pt: THREE.Vector3;
        if (i % 3 === 0) {
          pt = curvePoints.curve1.getPoint(p);
        } else if (i % 3 === 1) {
          pt = curvePoints.curve2.getPoint(p);
        } else {
          pt = curvePoints.curveDown.getPoint(p);
        }
        positions[i * 3] = pt.x;
        positions[i * 3 + 1] = pt.y;
        positions[i * 3 + 2] = pt.z;
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Synaptic Beams */}
      <primitive object={new THREE.Line(curvePoints.geo1, new THREE.LineBasicMaterial({ color: palette.planner, transparent: true, opacity: 0.45 }))} />
      <primitive object={new THREE.Line(curvePoints.geo2, new THREE.LineBasicMaterial({ color: palette.engine, transparent: true, opacity: 0.45 }))} />
      <primitive object={new THREE.Line(curvePoints.geoDown, new THREE.LineBasicMaterial({ color: palette.retriever, transparent: true, opacity: 0.35 }))} />

      {/* Flowing Data Packet Tokens */}
      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial
          size={0.09}
          color={palette.planner}
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* NODE 1: Planner Node (Icosahedron) */}
      <group position={[-2.8, 0.4, 0]} onClick={() => onSelectNode?.(0)}>
        <mesh ref={plannerMeshRef}>
          <icosahedronGeometry args={[0.65, 1]} />
          <meshBasicMaterial
            wireframe
            color={palette.planner}
            transparent
            opacity={activeNodeIndex === 0 ? 0.95 : 0.65}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshBasicMaterial color={palette.planner} />
        </mesh>
      </group>

      {/* NODE 2: Retriever Core (Octahedron + Nested Ring) */}
      <group position={[0, -0.3, 0.4]} onClick={() => onSelectNode?.(1)}>
        <mesh ref={retrieverMeshRef}>
          <octahedronGeometry args={[0.7, 0]} />
          <meshBasicMaterial
            wireframe
            color={palette.retriever}
            transparent
            opacity={activeNodeIndex === 1 ? 0.95 : 0.65}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[0.42, 0.02, 12, 32]} />
          <meshBasicMaterial color={palette.retriever} transparent opacity={0.7} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshBasicMaterial color={palette.retriever} />
        </mesh>
      </group>

      {/* NODE 3: Inference Engine (Torus + Core) */}
      <group position={[2.8, 0.3, 0]} onClick={() => onSelectNode?.(2)}>
        <mesh ref={engineMeshRef}>
          <torusGeometry args={[0.55, 0.18, 14, 28]} />
          <meshBasicMaterial
            wireframe
            color={palette.engine}
            transparent
            opacity={activeNodeIndex === 2 ? 0.95 : 0.65}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshBasicMaterial color={palette.engine} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Keeps all three nodes in frame. The camera distance was set for the wide
 * desktop box; in a phone-width box the outer nodes (at x = ±2.8, plus their
 * shells) fell outside the view and were cut in half at the edges. Only ever
 * pulls back - the desktop framing is unchanged.
 */
function FitCamera() {
  const { camera, size } = useThree();
  React.useLayoutEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    if (!perspective.isPerspectiveCamera) return;
    const aspect = size.width / Math.max(1, size.height);
    const halfTan = Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2));
    // Half-width the frame must cover: outermost node plus its shell and label.
    const needed = 4.1;
    perspective.position.z = Math.max(7.2, needed / (halfTan * aspect));
    perspective.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

export default function AgentSynapseField({
  className,
  variant = 'dark',
  activeNodeIndex,
  onSelectNode,
}: AgentSynapseFieldProps) {
  usePointerTracking();
  useCanvasMeasureKick();

  return (
    <div className={className}>
      <Canvas
        camera={{ position: [0, 0, 7.2], fov: 42 }}
        dpr={typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio) : 1}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <FitCamera />
        <ambientLight intensity={0.4} />
        <SynapseScene
          variant={variant}
          activeNodeIndex={activeNodeIndex}
          onSelectNode={onSelectNode}
        />
      </Canvas>
    </div>
  );
}
