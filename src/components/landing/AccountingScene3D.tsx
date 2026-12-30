import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
import { useT } from '../../i18n/LanguageProvider';
import { buildAccountingDeskScene } from './three/models';
import { createAccountingTextures, type SceneDisposables } from './three/textures';

// Module-scope scratch objects to avoid GC allocations inside the render loop
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function detectSoftwareGl(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
    return /swiftshader|llvmpipe|software|angle.*swiftshader|mesa offscreen/.test(rendererStr);
  } catch {
    return false;
  }
}

export const AccountingScene3D: React.FC = () => {
  const { t } = useT();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const resetHandlerRef = useRef<(() => void) | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [hasDragged, setHasDragged] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    const disposables: SceneDisposables = {
      geometries: [],
      materials: [],
      textures: [],
    };
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    let rafId = 0;
    let softwareTimer: number | null = null;
    let disposed = false;

    try {
      // Check basic WebGL availability before constructing Three renderer
      const testCanvas = document.createElement('canvas');
      const glProbe =
        testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl');
      if (!glProbe) {
        setWebglFailed(true);
        return;
      }
      if ('getExtension' in glProbe) {
        glProbe.getExtension('WEBGL_lose_context')?.loseContext();
      }

      const initWidth = Math.max(container.clientWidth, 320);
      const initHeight = Math.max(container.clientHeight, 240);

      // Probe software renderer safely via WebGLRenderer first
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });

      const isSoftwareGl = detectSoftwareGl(renderer);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(initWidth, initHeight, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.style.touchAction = 'pan-y';
      canvas.setAttribute('aria-hidden', 'true');
      container.innerHTML = '';
      container.appendChild(canvas);

      // Scene & camera framed for a rich hero 3/4 executive desk perspective
      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x0b0a09, 14, 28);

      const camera = new THREE.PerspectiveCamera(34, initWidth / initHeight, 0.1, 60);
      camera.position.set(0.35, 5.15, 7.65);
      camera.lookAt(-0.1, 0.25, -0.05);

      // Physically grounded RoomEnvironment reflections on every device
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envRT = pmremGenerator.fromScene(roomEnv, 0.02);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.65;
      roomEnv.dispose();

      // Studio lighting strictly tuned to warm brand palette (no blue/purple/green)
      const hemi = new THREE.HemisphereLight(0xf6e9da, 0x261d15, 0.92);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.4);
      keyLight.position.set(5.5, 8.8, 5.2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 512;
      keyLight.shadow.mapSize.height = 512;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -5.5;
      keyLight.shadow.camera.right = 5.5;
      keyLight.shadow.camera.top = 5.5;
      keyLight.shadow.camera.bottom = -5.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
      scene.add(keyLight);

      // Warm Rodeo Dust rim light separating dark obsidian edges from the black hero backdrop
      const rimLight = new THREE.DirectionalLight(0xd9b99b, 1.25);
      rimLight.position.set(-5.8, 4.6, -4.4);
      scene.add(rimLight);

      // Build procedural textures & multi-part accounting desk
      const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), isSoftwareGl ? 2 : 4);
      const textures = createAccountingTextures(anisotropy, disposables);
      const handles = buildAccountingDeskScene(textures, disposables);
      scene.add(handles.root);

      // Interaction state (module-clean refs inside effect, no React state churn in RAF)
      let hoverRotX = 0;
      let hoverRotY = 0;
      let dragOffsetYaw = 0;
      let dragOffsetPitch = 0;
      let isDragging = false;
      let lastClientX = 0;
      let lastClientY = 0;
      let currentRotX = 0;
      let currentRotY = -0.14;
      let activeHoverType: string | null = null;
      let activeBarIndex = -1;
      let isVisible = true;
      let isTabVisible = !document.hidden;
      let elapsed = 0;
      let lastTime = performance.now();

      // Smooth reset action exposed to subtle icon button
      resetHandlerRef.current = () => {
        dragOffsetYaw = 0;
        dragOffsetPitch = 0;
        hoverRotX = 0;
        hoverRotY = 0;
        setHasDragged(false);
        if (reducedMotion) renderSingleFrame();
      };

      const renderSingleFrame = () => {
        if (!renderer || disposed) return;
        renderer.render(scene, camera);
      };

      // Proper pointer → NDC helper for hover tilt + raycast picking
      const updatePointerNdc = (clientX: number, clientY: number) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const checkHover = () => {
        if (isDragging || isSoftwareGl) return;
        _raycaster.setFromCamera(_pointer, camera);
        const hits = _raycaster.intersectObjects(handles.hoverables, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && !obj.userData.interactiveType) {
            obj = obj.parent;
          }
          if (obj) {
            activeHoverType = String(obj.userData.interactiveType);
            activeBarIndex =
              typeof obj.userData.barIndex === 'number' ? obj.userData.barIndex : -1;
            canvas.style.cursor = 'pointer';
            return;
          }
        }
        activeHoverType = null;
        activeBarIndex = -1;
        canvas.style.cursor = isDragging ? 'grabbing' : 'grab';
      };

      let lastRaycastTime = 0;
      const onPointerMove = (e: PointerEvent) => {
        updatePointerNdc(e.clientX, e.clientY);

        if (isDragging) {
          const dx = e.clientX - lastClientX;
          const dy = e.clientY - lastClientY;
          lastClientX = e.clientX;
          lastClientY = e.clientY;
          dragOffsetYaw = THREE.MathUtils.clamp(dragOffsetYaw + dx * 0.0085, -1.15, 1.15);
          dragOffsetPitch = THREE.MathUtils.clamp(dragOffsetPitch + dy * 0.0055, -0.32, 0.36);
          if (Math.abs(dragOffsetYaw) > 0.06 || Math.abs(dragOffsetPitch) > 0.05) {
            setHasDragged(true);
          }
          if (reducedMotion) {
            handles.root.rotation.y = -0.14 + dragOffsetYaw;
            handles.root.rotation.x = dragOffsetPitch;
            renderSingleFrame();
          }
          return;
        }

        // Smooth subtle hover tilt tracking cursor
        hoverRotY = _pointer.x * 0.24;
        hoverRotX = -_pointer.y * 0.12;

        const now = performance.now();
        if (now - lastRaycastTime > 65) {
          lastRaycastTime = now;
          checkHover();
        }
      };

      const onPointerDown = (e: PointerEvent) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        isDragging = true;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        canvas.style.cursor = 'grabbing';
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture issues on synthetic pointers
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        isDragging = false;
        canvas.style.cursor = 'grab';
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      };

      const onPointerLeave = () => {
        if (!isDragging) {
          hoverRotX = 0;
          hoverRotY = 0;
          activeHoverType = null;
          activeBarIndex = -1;
        }
      };

      canvas.style.cursor = 'grab';
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      canvas.addEventListener('pointerleave', onPointerLeave);

      // Software WebGL GPU-safe fenceSync pacing helper
      const afterDraw = (callback: () => void) => {
        if (!renderer || disposed) return;
        const gl = renderer.getContext();
        if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            if (!sync) {
              softwareTimer = window.setTimeout(callback, 80);
              return;
            }
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
              gl.deleteSync(sync);
              softwareTimer = window.setTimeout(callback, 80);
            } else {
              softwareTimer = window.setTimeout(poll, 16);
            }
          };
          softwareTimer = window.setTimeout(poll, 16);
        } else {
          softwareTimer = window.setTimeout(callback, 80);
        }
      };

      // Animation loop
      const tick = () => {
        if (disposed || !isVisible || !isTabVisible) return;

        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        elapsed += dt;

        // Gentle idle breathing sway (blends cleanly with mouse hover & user drag)
        const idleYaw = reducedMotion ? 0 : Math.sin(elapsed * 0.55) * 0.085;
        const idlePitch = reducedMotion ? 0 : Math.cos(elapsed * 0.4) * 0.025;

        const targetYaw = -0.14 + idleYaw + hoverRotY + dragOffsetYaw;
        const targetPitch = idlePitch + hoverRotX + dragOffsetPitch;

        currentRotY = THREE.MathUtils.damp(currentRotY, targetYaw, 6.2, dt);
        currentRotX = THREE.MathUtils.damp(currentRotX, targetPitch, 6.2, dt);

        handles.root.rotation.y = currentRotY;
        handles.root.rotation.x = currentRotX;

        // Subtle live elevation on desk root + interactive accounting pieces
        if (!reducedMotion) {
          handles.root.position.y = Math.sin(elapsed * 0.9) * 0.045;
        }

        // Profit bars gently breathe and rise when hovered
        for (let i = 0; i < handles.profitBars.length; i++) {
          const bar = handles.profitBars[i];
          const baseY = handles.profitBarBaseY[i];
          const wave = reducedMotion ? 0 : Math.sin(elapsed * 1.6 + i * 0.7) * 0.022;
          const hoverBoost = activeHoverType === 'bar' && activeBarIndex === i ? 0.14 : 0;
          const targetY = baseY + wave + hoverBoost;
          bar.position.y = THREE.MathUtils.damp(bar.position.y, targetY, 8.5, dt);
        }

        // Calculator lifts gently on hover
        const calcTargetY = activeHoverType === 'calculator' ? 0.11 : 0;
        handles.calcGroup.position.y = THREE.MathUtils.damp(
          handles.calcGroup.position.y,
          calcTargetY,
          8.5,
          dt,
        );

        // Invoice card lifts subtly on hover
        const invTargetY = activeHoverType === 'invoice' ? 0.1 : 0;
        handles.invoiceGroup.position.y = THREE.MathUtils.damp(
          handles.invoiceGroup.position.y,
          invTargetY,
          8.5,
          dt,
        );

        // Coin stacks shimmer-lift gently when hovered
        const coinTargetY = activeHoverType === 'coins' ? 0.09 : 0;
        for (let i = 0; i < handles.coinStacks.length; i++) {
          handles.coinStacks[i].position.y = THREE.MathUtils.damp(
            handles.coinStacks[i].position.y,
            coinTargetY,
            8.5,
            dt,
          );
        }

        renderSingleFrame();

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      const startLoop = () => {
        if (disposed || reducedMotion) return;
        window.cancelAnimationFrame(rafId);
        if (softwareTimer !== null) window.clearTimeout(softwareTimer);
        lastTime = performance.now();
        if (isSoftwareGl) {
          tick();
        } else {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      // Initial sharp frame immediately (and final frame for reduced-motion)
      handles.root.rotation.y = currentRotY;
      renderSingleFrame();
      if (!reducedMotion) {
        startLoop();
      }

      // Pause when scrolled off-screen
      const intersectionObs = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isVisible = entry.isIntersecting;
          if (isVisible && isTabVisible && !reducedMotion) {
            startLoop();
          } else {
            window.cancelAnimationFrame(rafId);
            if (softwareTimer !== null) window.clearTimeout(softwareTimer);
          }
        },
        { threshold: 0.05 },
      );
      intersectionObs.observe(container);

      // Pause when browser tab is hidden
      const onVisibilityChange = () => {
        isTabVisible = !document.hidden;
        if (isVisible && isTabVisible && !reducedMotion) {
          startLoop();
        } else {
          window.cancelAnimationFrame(rafId);
          if (softwareTimer !== null) window.clearTimeout(softwareTimer);
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      // Responsive container resize
      const resizeObs = new ResizeObserver((entries) => {
        if (disposed || !renderer) return;
        const rect = entries[0]?.contentRect;
        if (!rect || rect.width < 10 || rect.height < 10) return;
        camera.aspect = rect.width / rect.height;
        camera.updateProjectionMatrix();
        renderer.setSize(rect.width, rect.height, false);
        if (reducedMotion || !isVisible) renderSingleFrame();
      });
      resizeObs.observe(container);

      // Handle context loss gracefully
      const onContextLost = (e: Event) => {
        e.preventDefault();
        window.cancelAnimationFrame(rafId);
        if (softwareTimer !== null) window.clearTimeout(softwareTimer);
      };
      const onContextRestored = () => {
        if (!reducedMotion && isVisible && isTabVisible) startLoop();
      };
      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);

      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        if (softwareTimer !== null) window.clearTimeout(softwareTimer);
        intersectionObs.disconnect();
        resizeObs.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        canvas.removeEventListener('pointerleave', onPointerLeave);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);

        disposables.geometries.forEach((g) => g.dispose());
        disposables.materials.forEach((m) => m.dispose());
        disposables.textures.forEach((tex) => tex.dispose());
        envRT?.dispose();
        pmremGenerator?.dispose();
        renderer?.dispose();
        if (canvas.parentElement === container) {
          container.removeChild(canvas);
        }
        resetHandlerRef.current = null;
      };
    } catch {
      setWebglFailed(true);
      renderer?.dispose();
      return undefined;
    }
  }, []);

  if (webglFailed) {
    return (
      <div className="aspect-[4/3] w-full rounded-[16px] border border-rodeo-dust/35 bg-[#12100E] flex flex-col items-center justify-center p-8 text-center">
        <div className="font-bold tracking-[0.2em] text-text-on-black text-[20px]">
          {t('app.wordmark')}
        </div>
        <p className="mt-2 text-rodeo-dust max-w-xs">{t('app.tagline')}</p>
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <div
        ref={mountRef}
        className="aspect-[4/3] w-full rounded-[16px] overflow-hidden border border-rodeo-dust/25 bg-[#0D0B09]"
      />
      {hasDragged && (
        <button
          type="button"
          onClick={() => resetHandlerRef.current?.()}
          aria-label={t('landing.resetView')}
          title={t('landing.resetView')}
          className="absolute top-3 right-3 min-w-[38px] min-h-[38px] rounded-[10px] bg-black/80 border border-rodeo-dust/40 text-rodeo-dust hover:text-text-on-black hover:border-rodeo-dust inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
};

export default AccountingScene3D;
