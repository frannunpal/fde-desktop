import { type FC, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const LoginAnimation: FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(
      45,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      100,
    );
    camera.position.set(3, 2, 3.5);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
    });
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = false;

    // ── Scene background (same as CSS background for seamless look) ──
    scene.background = new THREE.Color(0x0a0a1a);

    // ── Controls ──
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.5;
    controls.minDistance = 2;
    controls.maxDistance = 8;
    controls.maxPolarAngle = Math.PI / 2.2;
    controls.target.set(0, 0.3, 0);

    // ── Lights ──
    const ambient = new THREE.AmbientLight(0x222244, 0.5);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0x00f0ff, 3);
    keyLight.position.set(4, 5, 3);
    keyLight.castShadow = false;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x4466ff, 1.5);
    fillLight.position.set(-3, 2, -2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x0088cc, 1);
    rimLight.position.set(0, -4, 3);
    scene.add(rimLight);

    // ── Ground grid ──
    const gridMat = new THREE.LineBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.08,
    });
    const gridSize = 6;
    const divisions = 20;
    const step = gridSize / divisions;
    const half = gridSize / 2;
    for (let i = 0; i <= divisions; i++) {
      const pos = -half + i * step;
      const geoX = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-half, -0.58, pos),
        new THREE.Vector3(half, -0.58, pos),
      ]);
      scene.add(new THREE.Line(geoX, gridMat));
      const geoZ = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(pos, -0.58, -half),
        new THREE.Vector3(pos, -0.58, half),
      ]);
      scene.add(new THREE.Line(geoZ, gridMat));
    }

    // ── Load GLB with Draco ──
    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    loader.setDRACOLoader(dracoLoader);

    let model: THREE.Group | null = null;

    loader.load(
      '/assets/fde_login_scene.glb',
      gltf => {
        model = gltf.scene;
        model.scale.set(0.8, 0.8, 0.8);
        model.position.y = 0.3;
        // Disable all shadows and remove emissive materials
        model.traverse(child => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = false;
            child.receiveShadow = false;
            // Remove any emissive glow that might project onto the ground
            if (child.material) {
              const mats = Array.isArray(child.material) ? child.material : [child.material];
              for (const mat of mats) {
                if (
                  mat instanceof THREE.MeshStandardMaterial ||
                  mat instanceof THREE.MeshPhysicalMaterial
                ) {
                  mat.emissive = new THREE.Color(0x000000);
                  mat.emissiveIntensity = 0;
                  mat.envMapIntensity = 0;
                }
              }
            }
          }
        });
        scene.add(model);
      },
      undefined,
      err => console.warn('[LoginAnimation] GLB load error:', err),
    );

    // ── Animation ──
    let time = 0;
    const animate = () => {
      time += 0.01;

      if (model) {
        model.rotation.x = Math.sin(time * 0.2) * 0.1;
        model.rotation.y += 0.005;
        model.position.y = 0.3 + Math.sin(time * 0.5) * 0.05;
      }

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };

    animate();

    // ── Resize ──
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    // Call once to set initial size (renderer.setSize sets canvas.style.width/height,
    // so we must use window dimensions, not canvas.clientWidth which would return
    // the pixel size set by the previous renderer.setSize call)
    handleResize();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'auto',
      }}
    />
  );
};

export default LoginAnimation;
