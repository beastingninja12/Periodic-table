import * as React from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'

function FullscreenPlane({ color }: { color: string }) {
  const { viewport } = useThree()
  return (
    <mesh scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color={color} transparent opacity={0.2} />
    </mesh>
  )
}

export function BloomCanvas({ color }: { color: string }) {
  return (
    <Canvas orthographic camera={{ zoom: 1, position: [0, 0, 10] }} dpr={[1, 2]}>
      <FullscreenPlane color={color} />
      <EffectComposer multisampling={4}>
        <Bloom intensity={1.1} luminanceThreshold={0} luminanceSmoothing={0.85} mipmapBlur />
      </EffectComposer>
    </Canvas>
  )
}


