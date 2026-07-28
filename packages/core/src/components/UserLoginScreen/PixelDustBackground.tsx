import { type FC, useEffect, useRef } from 'react';
import * as THREE from 'three';

const PIXEL = 4;

interface DustParticle {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  alpha: number;
}

const PixelDustBackground: FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
    });
    const w = Math.max(canvas.clientWidth || window.innerWidth, 1);
    const h = Math.max(canvas.clientHeight || window.innerHeight, 1);
    renderer.setSize(w, h);
    renderer.setPixelRatio(1);

    // ── Pixel dust particles ──
    const dustCount = 80;
    const dust: DustParticle[] = [];
    const positions = new Float32Array(dustCount * 3);

    for (let i = 0; i < dustCount; i++) {
      const x = Math.random();
      const y = Math.random();
      dust.push({
        x,
        y,
        size: PIXEL * (1 + Math.floor(Math.random() * 3)),
        speed: 0.002 + Math.random() * 0.008,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.03 + Math.random() * 0.1,
      });
      positions[i * 3] = x * 2 - 1;
      positions[i * 3 + 1] = y * 2 - 1;
      positions[i * 3 + 2] = 0;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0x00f0ff,
      size: PIXEL,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: false,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // ── Central glow ──
    const glowGeo = new THREE.PlaneGeometry(2, 2);
    const glowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: [canvas.clientWidth, canvas.clientHeight] },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec2 uResolution;
        varying vec2 vUv;

        void main() {
          vec2 center = vec2(0.5);
          float d = distance(vUv, center);
          float glow = exp(-d * d * 8.0) * 0.04;
          float pulse = 0.5 + 0.5 * sin(uTime * 0.3);
          gl_FragColor = vec4(0.0, 0.94, 1.0, glow * (0.8 + 0.2 * pulse));
        }
      `,
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    scene.add(glow);

    // ── Animation ──
    let time = 0;
    const animate = () => {
      time += 0.015;

      // Update dust positions
      const pos = geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < dustCount; i++) {
        const d = dust[i];
        d.x += d.speed * Math.sin(time * 0.3 + d.phase);
        d.y += d.speed * Math.cos(time * 0.2 + d.phase * 1.3);
        if (d.x < 0) d.x = 1;
        if (d.x > 1) d.x = 0;
        if (d.y < 0) d.y = 1;
        if (d.y > 1) d.y = 0;
        pos[i * 3] = d.x * 2 - 1;
        pos[i * 3 + 1] = d.y * 2 - 1;
      }
      geometry.attributes.position.needsUpdate = true;

      glowMat.uniforms.uTime.value = time;

      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      glowMat.uniforms.uResolution.value = [w, h];
    };
    window.addEventListener('resize', handleResize);
    // Call once to set initial size (same reason as LoginAnimation — renderer.setSize
    // sets canvas.style.width/height, so we must use window dimensions)
    handleResize();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      glowMat.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
};

export default PixelDustBackground;
