import { useEffect, useRef, useState, type JSX } from 'react';
import * as THREE from 'three';

import { cn } from '@/lib/utils';

export interface MilkyWayProps {
  className?: string;
  enableParallax?: boolean;
  showVignette?: boolean;
  fadeInDuration?: number;
}

function createStarTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.2, 'rgba(238, 242, 255, 0.9)');
    gradient.addColorStop(0.5, 'rgba(147, 197, 253, 0.25)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createNebulaCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const puffs = [
      { x: 64, y: 64, r: 62, alpha: 0.42 },
      { x: 52, y: 58, r: 44, alpha: 0.26 },
      { x: 76, y: 68, r: 42, alpha: 0.24 },
      { x: 62, y: 74, r: 36, alpha: 0.2 },
    ];

    for (const puff of puffs) {
      const gradient = ctx.createRadialGradient(puff.x, puff.y, 0, puff.x, puff.y, puff.r);
      gradient.addColorStop(0, `rgba(255, 255, 255, ${puff.alpha})`);
      gradient.addColorStop(0.45, `rgba(255, 255, 255, ${puff.alpha * 0.45})`);
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createCoreGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.18, 'rgba(255, 241, 242, 0.92)');
    gradient.addColorStop(0.42, 'rgba(244, 114, 182, 0.35)');
    gradient.addColorStop(0.72, 'rgba(139, 92, 246, 0.1)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createFlareStarTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const halo = ctx.createRadialGradient(64, 64, 0, 64, 64, 42);
    halo.addColorStop(0, 'rgba(255, 255, 255, 1)');
    halo.addColorStop(0.2, 'rgba(219, 234, 254, 0.8)');
    halo.addColorStop(0.55, 'rgba(96, 165, 250, 0.2)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 128, 128);

    ctx.save();
    ctx.translate(64, 64);
    for (let i = 0; i < 2; i++) {
      ctx.rotate((i * Math.PI) / 2);
      const spike = ctx.createLinearGradient(-60, 0, 60, 0);
      spike.addColorStop(0, 'rgba(255, 255, 255, 0)');
      spike.addColorStop(0.45, 'rgba(219, 234, 254, 0.55)');
      spike.addColorStop(0.5, 'rgba(255, 255, 255, 0.98)');
      spike.addColorStop(0.55, 'rgba(219, 234, 254, 0.55)');
      spike.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = spike;
      ctx.beginPath();
      ctx.ellipse(0, 0, 60, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function sampleGalaxyColor(normalizedRadius: number): THREE.Color {
  const coreWhite = new THREE.Color('#ffffff');
  const innerPink = new THREE.Color('#f472b6');
  const midPurple = new THREE.Color('#8b5cf6');
  const outerBlue = new THREE.Color('#2563eb');
  const deepRim = new THREE.Color('#1e3a8a');

  const color = new THREE.Color();
  if (normalizedRadius < 0.14) {
    color.copy(coreWhite).lerp(innerPink, normalizedRadius / 0.14);
  } else if (normalizedRadius < 0.42) {
    color.copy(innerPink).lerp(midPurple, (normalizedRadius - 0.14) / 0.28);
  } else if (normalizedRadius < 0.78) {
    color.copy(midPurple).lerp(outerBlue, (normalizedRadius - 0.42) / 0.36);
  } else {
    color.copy(outerBlue).lerp(deepRim, (normalizedRadius - 0.78) / 0.22);
  }
  return color;
}

export function MilkyWay({
  className,
  enableParallax = true,
  showVignette = true,
  fadeInDuration = 1200,
}: MilkyWayProps): JSX.Element {
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(() => fadeInDuration <= 0);

  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#030614', 0.032);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 120);
    camera.position.set(0, 4.1, 8.6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const starTexture = createStarTexture();
    const nebulaTexture = createNebulaCloudTexture();
    const coreGlowTexture = createCoreGlowTexture();
    const flareTexture = createFlareStarTexture();

    const galaxyGroup = new THREE.Group();
    galaxyGroup.rotation.x = 0.24;
    galaxyGroup.rotation.z = -0.15;
    scene.add(galaxyGroup);

    const coreMaterial = new THREE.SpriteMaterial({
      map: coreGlowTexture,
      color: '#ffffff',
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const coreSprite = new THREE.Sprite(coreMaterial);
    coreSprite.scale.set(5.4, 3.2, 1);
    galaxyGroup.add(coreSprite);

    const cloudCount = 3200;
    const galaxyRadius = 13.5;
    const branches = 3;
    const spinFactor = 2.25;

    const cloudPositions = new Float32Array(cloudCount * 3);
    const cloudColors = new Float32Array(cloudCount * 3);

    for (let i = 0; i < cloudCount; i++) {
      const i3 = i * 3;
      const radius = Math.pow(Math.random(), 1.15) * galaxyRadius;
      const spinAngle = radius * spinFactor;
      const branchAngle = ((i % branches) / branches) * Math.PI * 2;

      const spread = 0.24 + (radius / galaxyRadius) * 0.65;
      const offsetX = Math.pow(Math.random(), 2.4) * (Math.random() < 0.5 ? 1 : -1) * spread;
      const offsetY =
        Math.pow(Math.random(), 2.8) *
        (Math.random() < 0.5 ? 1 : -1) *
        (0.18 + (1 - radius / galaxyRadius) * 0.28);
      const offsetZ = Math.pow(Math.random(), 2.4) * (Math.random() < 0.5 ? 1 : -1) * spread;

      cloudPositions[i3] = Math.cos(branchAngle + spinAngle) * radius + offsetX;
      cloudPositions[i3 + 1] = offsetY;
      cloudPositions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + offsetZ;

      const color = sampleGalaxyColor(radius / galaxyRadius);
      color.offsetHSL((Math.random() - 0.5) * 0.04, 0.05, 0);

      cloudColors[i3] = color.r;
      cloudColors[i3 + 1] = color.g;
      cloudColors[i3 + 2] = color.b;
    }

    const cloudGeometry = new THREE.BufferGeometry();
    cloudGeometry.setAttribute('position', new THREE.BufferAttribute(cloudPositions, 3));
    cloudGeometry.setAttribute('color', new THREE.BufferAttribute(cloudColors, 3));

    const cloudMaterial = new THREE.PointsMaterial({
      size: 1.85,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      map: nebulaTexture,
      transparent: true,
      opacity: 0.24,
    });

    galaxyGroup.add(new THREE.Points(cloudGeometry, cloudMaterial));

    const starCount = 18000;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      const isHaloStar = i < starCount * 0.16;

      if (isHaloStar) {
        const haloRadius = Math.pow(Math.random(), 1.8) * 5.2;
        const theta = Math.random() * Math.PI * 2;
        const verticalSpread = Math.pow(Math.random(), 2.2) * (Math.random() < 0.5 ? 1 : -1) * 2.4;

        starPositions[i3] = Math.cos(theta) * haloRadius;
        starPositions[i3 + 1] = verticalSpread;
        starPositions[i3 + 2] = Math.sin(theta) * haloRadius;

        const haloColor = new THREE.Color('#e0e7ff').lerp(
          new THREE.Color('#ffffff'),
          Math.random(),
        );
        starColors[i3] = haloColor.r;
        starColors[i3 + 1] = haloColor.g;
        starColors[i3 + 2] = haloColor.b;
      } else {
        const radius = Math.pow(Math.random(), 1.25) * galaxyRadius;
        const spinAngle = radius * spinFactor;
        const branchAngle = ((i % branches) / branches) * Math.PI * 2;

        const randomness = 0.34 * (0.4 + radius / galaxyRadius);
        const randomX =
          Math.pow(Math.random(), 2.6) *
          (Math.random() < 0.5 ? 1 : -1) *
          randomness *
          radius *
          0.35;
        const randomY = Math.pow(Math.random(), 2.8) * (Math.random() < 0.5 ? 1 : -1) * 0.35;
        const randomZ =
          Math.pow(Math.random(), 2.6) *
          (Math.random() < 0.5 ? 1 : -1) *
          randomness *
          radius *
          0.35;

        starPositions[i3] = Math.cos(branchAngle + spinAngle) * radius + randomX;
        starPositions[i3 + 1] = randomY;
        starPositions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + randomZ;

        const color = sampleGalaxyColor(radius / galaxyRadius).lerp(
          new THREE.Color('#ffffff'),
          0.45,
        );
        starColors[i3] = color.r;
        starColors[i3 + 1] = color.g;
        starColors[i3 + 2] = color.b;
      }
    }

    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

    const starMaterial = new THREE.PointsMaterial({
      size: 0.085,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      map: starTexture,
      transparent: true,
      opacity: 0.92,
    });

    galaxyGroup.add(new THREE.Points(starGeometry, starMaterial));

    const bgStarCount = 2600;
    const bgPositions = new Float32Array(bgStarCount * 3);

    for (let i = 0; i < bgStarCount; i++) {
      const i3 = i * 3;
      const r = 16 + Math.random() * 26;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      bgPositions[i3] = r * Math.sin(phi) * Math.cos(theta);
      bgPositions[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      bgPositions[i3 + 2] = r * Math.cos(phi);
    }

    const bgGeometry = new THREE.BufferGeometry();
    bgGeometry.setAttribute('position', new THREE.BufferAttribute(bgPositions, 3));

    const bgMaterial = new THREE.PointsMaterial({
      size: 0.085,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: '#dbeafe',
      map: starTexture,
      transparent: true,
      opacity: 0.75,
    });

    const bgStars = new THREE.Points(bgGeometry, bgMaterial);
    scene.add(bgStars);

    const flareCount = 42;
    const flarePositions = new Float32Array(flareCount * 3);

    for (let i = 0; i < flareCount; i++) {
      const i3 = i * 3;
      const r = 12 + Math.random() * 18;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      flarePositions[i3] = r * Math.sin(phi) * Math.cos(theta);
      flarePositions[i3 + 1] = Math.abs(r * Math.sin(phi) * Math.sin(theta)) * 0.85 - 2;
      flarePositions[i3 + 2] = r * Math.cos(phi);
    }

    const flareGeometry = new THREE.BufferGeometry();
    flareGeometry.setAttribute('position', new THREE.BufferAttribute(flarePositions, 3));

    const flareMaterial = new THREE.PointsMaterial({
      size: 0.85,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: '#e0f2fe',
      map: flareTexture,
      transparent: true,
      opacity: 0.95,
    });

    const flareStars = new THREE.Points(flareGeometry, flareMaterial);
    scene.add(flareStars);

    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (event: PointerEvent): void => {
      if (!enableParallax) return;
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    const updateSize = (): void => {
      const nextWidth = container.clientWidth || window.innerWidth;
      const nextHeight = container.clientHeight || window.innerHeight;
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(nextWidth, nextHeight);
    };

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);
    window.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    });

    const startTime = performance.now();
    let animationFrameId = 0;

    const animate = (): void => {
      const elapsed = (performance.now() - startTime) * 0.001;

      galaxyGroup.rotation.y = elapsed * 0.085;
      bgStars.rotation.y = -elapsed * 0.015;
      bgStars.rotation.x = elapsed * 0.008;
      flareStars.rotation.y = -elapsed * 0.015;
      flareStars.rotation.x = elapsed * 0.008;

      if (enableParallax) {
        camera.position.x += (pointer.x * 0.85 - camera.position.x) * 0.03;
        camera.position.y += (4.1 + pointer.y * 0.55 - camera.position.y) * 0.03;
      }
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      animationFrameId = window.requestAnimationFrame(animate);
    };

    animate();

    const fadeFrameId = window.requestAnimationFrame(() => {
      setIsVisible(true);
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.cancelAnimationFrame(fadeFrameId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();

      coreMaterial.dispose();
      cloudGeometry.dispose();
      cloudMaterial.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      bgGeometry.dispose();
      bgMaterial.dispose();
      flareGeometry.dispose();
      flareMaterial.dispose();
      starTexture.dispose();
      nebulaTexture.dispose();
      coreGlowTexture.dispose();
      flareTexture.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [enableParallax]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030614]',
        className,
      )}
    >
      <div
        ref={canvasContainerRef}
        style={{
          transitionDuration: fadeInDuration > 0 ? `${fadeInDuration}ms` : undefined,
        }}
        className={cn(
          'h-full w-full transition-opacity ease-out',
          isVisible ? 'opacity-100' : 'opacity-0',
        )}
      />

      {showVignette && (
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_25%,rgba(3,6,20,0.72)_100%)]" />
      )}
    </div>
  );
}

export default MilkyWay;
