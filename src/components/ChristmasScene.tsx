import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GIFT_BOXES } from '../shared/gifts';
import { buildLowPolyTree } from '../scene/christmasTree';
import { buildGiftBox, type GiftBoxHandle } from '../scene/giftBoxes';
import { createGiftTagTexture, createContactShadowTexture } from '../scene/textures';

interface ChristmasSceneProps {
  activeGiftId: string | null;
  onSelectGift: (giftId: string) => void;
}

export function ChristmasScene({ activeGiftId, onSelectGift }: ChristmasSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSelectGiftRef = useRef(onSelectGift);
  const boxesRef = useRef<GiftBoxHandle[]>([]);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    onSelectGiftRef.current = onSelectGift;
  }, [onSelectGift]);

  useEffect(() => {
    for (const box of boxesRef.current) {
      box.setOpen(box.id === activeGiftId);
    }
  }, [activeGiftId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);
    scene.fog = new THREE.Fog(0xffffff, 14, 28);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const aspect = width / Math.max(height, 1);
    const isPortrait = aspect < 0.85;
    const camera = new THREE.PerspectiveCamera(isPortrait ? 45 : 38, aspect, 0.1, 50);
    camera.position.set(0, isPortrait ? 2.75 : 2.35, isPortrait ? 6.35 : 4.65);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, isPortrait ? 1.56 : 1.32, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.9;
    controls.maxDistance = 9.0;
    controls.minPolarAngle = 0.36;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.8;
    controls.update();

    // Studio 3-point lighting tuned so colors look saturated, opaque, and rich on white
    const hemiLight = new THREE.HemisphereLight(0xf2f6fb, 0xd8cfc2, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7eb, 1.35);
    keyLight.position.set(3.8, 6.2, 4.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 4.2;
    keyLight.shadow.camera.bottom = -1.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe5f0ea, 0.55);
    rimLight.position.set(-3.5, 4.0, -4.2);
    scene.add(rimLight);

    // Subtle warm point light inside tree canopy for gentle warmth on ornaments
    const treeGlow = new THREE.PointLight(0xffe09c, 0.75, 4.5, 2);
    treeGlow.position.set(0, 1.85, 0.45);
    scene.add(treeGlow);

    // Pure white floor shadow receiver (invisible except for soft cast shadows)
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.11 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Textures & 3D Subjects
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const carolTagTexture = createGiftTagTexture(maxAniso);
    const shadowTexture = createContactShadowTexture();

    const treeHandle = buildLowPolyTree(shadowTexture);
    scene.add(treeHandle.group);

    const giftBoxes = GIFT_BOXES.map((spec) => {
      const box = buildGiftBox(spec, carolTagTexture, shadowTexture);
      scene.add(box.group);
      return box;
    });
    boxesRef.current = giftBoxes;

    const hitMeshes = giftBoxes.map((b) => b.hitMesh);
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer tap vs orbit drag detection
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let lastHoverCheck = 0;

    const updatePointerNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dx = e.clientX - downX;
      const dy = e.clientY - downY;
      const dist = Math.hypot(dx, dy);
      const elapsedMs = performance.now() - downTime;

      if (dist < 12 && elapsedMs < 380) {
        updatePointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        if (hits.length > 0) {
          const giftId = hits[0].object.userData.giftId as string | undefined;
          if (giftId) {
            onSelectGiftRef.current(giftId);
          }
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      updatePointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const hoveredId = hits.length > 0 ? (hits[0].object.userData.giftId as string | undefined) : undefined;

      renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';
      for (const box of giftBoxes) {
        box.setHovered(box.id === hoveredId);
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointerdown', handlePointerDown);
    domElem.addEventListener('pointerup', handlePointerUp);
    domElem.addEventListener('pointermove', handlePointerMove);
    domElem.addEventListener('webglcontextlost', handleContextLost);
    domElem.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const nextAspect = w / Math.max(h, 1);
      const nextPortrait = nextAspect < 0.85;
      camera.fov = nextPortrait ? 45 : 38;
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();
      controls.target.y = nextPortrait ? 1.56 : 1.32;
      controls.update();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop with software WebGL pacing
    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      controls.update();
      treeHandle.update(elapsed);

      for (let i = 0; i < giftBoxes.length; i += 1) {
        giftBoxes[i].update(delta, elapsed);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      domElem.removeEventListener('pointerdown', handlePointerDown);
      domElem.removeEventListener('pointerup', handlePointerUp);
      domElem.removeEventListener('pointermove', handlePointerMove);
      domElem.removeEventListener('webglcontextlost', handleContextLost);
      domElem.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      treeHandle.dispose();
      for (const box of giftBoxes) {
        box.dispose();
      }
      carolTagTexture.dispose();
      shadowTexture.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (domElem.parentElement === container) {
        container.removeChild(domElem);
      }
      boxesRef.current = [];
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-white px-6 text-center">
        <p className="font-editorial text-2xl text-neutral-700">
          Árbol de Navidad para José Gabriel
        </p>
        <p className="mt-2 max-w-xs text-sm text-neutral-500">
          Tu navegador suspendió los gráficos 3D. Puedes elegir una cajita para leer su mensaje:
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {GIFT_BOXES.map((box) => (
            <button
              key={box.id}
              type="button"
              onClick={() => onSelectGift(box.id)}
              className="min-h-[44px] rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm text-neutral-700 shadow-xs transition-transform active:scale-95"
            >
              José Gabriel · {box.sizeLabel}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="h-full w-full touch-none bg-white" />;
}
