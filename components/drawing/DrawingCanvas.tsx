'use client';

import * as React from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { View } from '@react-three/drei';

import { drawingBridge } from './runtime';

/**
 * The page's single WebGL canvas.
 *
 * It is fixed behind the content at viewport size, and each drawing on the
 * page is a drei `View` that tracks its own DOM slot and renders into that
 * rectangle with a scissor. One context serves every drawing, and only the
 * views on screen are drawn.
 *
 * Frames are drawn on demand: on scroll and resize (the views have to follow
 * their slots), on pointer movement over a drawing, and while something is
 * animating. At rest the canvas draws nothing at all.
 */

function Invalidator() {
  const invalidate = useThree((state) => state.invalidate);

  React.useEffect(() => {
    drawingBridge.invalidate = () => invalidate();
    const onChange = () => invalidate();
    window.addEventListener('scroll', onChange, { passive: true });
    window.addEventListener('resize', onChange);
    invalidate();
    return () => {
      drawingBridge.invalidate = () => {};
      window.removeEventListener('scroll', onChange);
      window.removeEventListener('resize', onChange);
    };
  }, [invalidate]);

  return null;
}

export default function DrawingCanvas({
  maxDpr,
  onReady,
}: {
  maxDpr: number;
  onReady: () => void;
}) {
  return (
    <Canvas
      aria-hidden
      frameloop="demand"
      dpr={[1, maxDpr]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      // Fixed over the page but under the header. Pointer events stay off: the
      // slots handle the pointer themselves and hit-test their own scene, so
      // the canvas can never swallow a click meant for the page.
      style={{ position: 'fixed', inset: 0, zIndex: 5, pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        onReady();
      }}
    >
      <Invalidator />
      <View.Port />
    </Canvas>
  );
}
