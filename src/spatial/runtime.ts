// SpatialRuntime — renderer, cena, câmera e seleção. Carregado sob demanda.
// Frame contínuo fora do React; React só recebe mudanças discretas pelo store.
// Uma câmera, um dono por vez (director | transition | orbit | tour).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Lot, Study } from '@/domain/types';
import { applyFilters } from '@/domain/lots';
import type { QualityTier, Store, UiState } from '@/features/selection/store';
import { cameraOwnerFor, transition as nextJourney, type JourneyEvent } from '@/features/journey/machine';
import { JOURNEYS, localProgress, sceneAt } from '@/features/journey/shots';
import type { Poi } from '@/features/journey/pois';
import { heightAt, implantPadAmount, smoothstep } from './terrain-height';
import { createMaterials } from './palette';
import { syncHouseLighting, type HouseBuild } from './world/building-kit';
import { buildLights, buildSky, PRESETS, SUN_DIR } from './world/atmosphere';
import type { Pose } from './camera/keyframes';
import { clonePose, Director, emptyPose, lerpPose, Transition } from './camera/director';
import { createWorld, worldSteps, type WorldFrame } from './worlds';

export interface RuntimeOptions {
  canvas: HTMLCanvasElement;
  study: Study;
  store: Store<UiState>;
  getProgress: () => number;
  poiLayer: HTMLElement | null;
  quality: QualityTier;
  /** Ajuste automático de DPR/densidade por tempo de quadro medido (desligado quando o perfil é fixado com ?q=). */
  adaptive?: boolean;
  onFirstFrame: () => void;
  qa?: boolean;
  signal?: AbortSignal;
}

export interface Runtime {
  enterExplore(): void;
  leaveExplore(): void;
  enterTour(): void;
  leaveTour(): void;
  tourGo(i: number): void;
  zoom(factor: number): void;
  resetExplore(): void;
  focusLot(id: string): void;
  focusPoi(id: string): void;
  projectLot(id: string): { x: number; y: number } | null;
  info(): Record<string, unknown>;
  /** Pausa o desenho quando o palco não está visível (landing com várias vertentes). */
  setActive(on: boolean): void;
  dispose(): void;
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export async function createRuntime(o: RuntimeOptions): Promise<Runtime> {
  const { canvas, study, store } = o;
  const J = JOURNEYS[study.development.vertical];
  let disposed = false;
  const tier = o.quality;
  const STEPS = ['Luz e atmosfera', ...worldSteps(study)];
  const step = async (i: number) => {
    store.setState({ loadStep: { done: i, total: STEPS.length, label: STEPS[Math.min(i, STEPS.length - 1)] } });
    await nextFrame();
    if (disposed || o.signal?.aborted) throw new Error('aborted');
  };

  // ---------------- renderer ----------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, preserveDrawingBuffer: !!o.qa });
  const maxDpr = tier === 'full' ? 2 : tier === 'balanced' ? 1.5 : 1;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 1, 9000);
  const M = createMaterials();
  try {
    return await buildWorld();
  } catch (err) {
    // interrompido (desmontagem) ou falha: libera o contexto WebGL em vez de vazar
    disposed = true;
    scene.traverse((ob) => (ob as THREE.Mesh).geometry?.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    throw err;
  }

  async function buildWorld(): Promise<Runtime> {

  await step(0);
  const sky = buildSky();
  scene.add(sky.mesh);
  const rig = buildLights(tier === 'static' ? 1024 : 2048);
  scene.add(rig.sun, rig.sun.target, rig.hemi);
  scene.fog = rig.fog;
  scene.background = new THREE.Color(PRESETS.day.fog);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envFor = (night: boolean) => {
    const s = new THREE.Scene();
    const skyClone = new THREE.Mesh(sky.mesh.geometry, sky.material.clone());
    const u = (skyClone.material as THREE.ShaderMaterial).uniforms;
    const pre = night ? PRESETS.night : PRESETS.day;
    u.uZenith.value = new THREE.Color(pre.zenith);
    u.uHorizon.value = new THREE.Color(pre.horizon);
    u.uGround.value = new THREE.Color(pre.ground);
    u.uSunGlow.value = pre.sunGlow;
    s.add(skyClone);
    const rt = pmrem.fromScene(s, 0.02, 1, 6000);
    (skyClone.material as THREE.Material).dispose();
    return rt;
  };
  const envDay = envFor(false);
  let envNight: THREE.WebGLRenderTarget | null = null;
  scene.environment = envDay.texture;

  // mundo da vertente: relevo, entorno, terrenos, construções e camadas de leitura
  const world = await createWorld(study, { scene, M, tier, journey: J, step: (i) => step(i + 1) });
  const lots = world.lots;
  const existing = world.existing;
  const lotById = new Map(study.lots.map((l) => [l.id, l]));
  const featured = () => lotById.get(study.development.featuredLotId)!;
  camera.far = world.far;
  camera.updateProjectionMatrix();

  const pois: Poi[] = world.markers;
  const poiPos = new Map(pois.map((p) => [p.id, new THREE.Vector3(p.x, heightAt(p.x, p.y) + p.lift, -p.y)]));
  // faixa livre dos marcadores no retrato (ver o laço de quadro)
  let copyScene = '';
  let copyReadAt = -1;
  let copyBottom = 0;
  let copyRight = 0;
  let flagTop = Infinity;
  const poiEls = new Map<string, HTMLElement>();
  const collectPois = () => {
    poiEls.clear();
    o.poiLayer?.querySelectorAll<HTMLElement>('[data-poi]').forEach((el) => poiEls.set(el.dataset.poi!, el));
  };
  collectPois();

  // ---------------- câmera e direção ----------------
  const director = new Director();
  const pose = emptyPose();
  const desired = emptyPose();
  let portrait = false;
  let focusLot: Lot = lotById.get(store.getState().selectedLotId ?? '') ?? featured();
  world.onFocus(focusLot);
  let preview: HouseBuild | null = null;
  let blendFrom: Pose | null = null;
  let blendT = 1;
  let ts = o.getProgress();
  let savedTs = ts;
  let savedScroll = 0;
  let trans: Transition | null = null;
  let transEvent: JourneyEvent | null = null;
  let tourTrans: Transition | null = null;
  let orbitFly: Transition | null = null;
  let shiftX = 0, shiftY = 0;

  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = world.orbit.minDistance;
  controls.maxDistance = world.orbit.maxDistance;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.screenSpacePanning = false;
  controls.zoomToCursor = true;
  // OrbitControls.connect() força touch-action:none inline; na jornada o toque precisa rolar a página.
  // O CSS (html.is-exploring) devolve touch-action:none só no modo explorar.
  canvas.style.touchAction = '';

  const focusHouse = (): HouseBuild | null => {
    const ex = existing.find((h) => h.lotId === focusLot.id);
    return ex ?? preview;
  };

  const rebuildPreview = () => {
    if (preview) {
      scene.remove(preview.group);
      if (preview.envelope) scene.remove(preview.envelope);
      preview.dispose();
      preview = null;
    }
    const s = store.getState();
    if (focusLot.buildingId || focusLot.publication !== 'published') return;
    preview = world.makeBuild(focusLot, s.scenarioId);
    if (!preview) return;
    preview.setGrowth(0);
    scene.add(preview.group);
    if (preview.envelope) scene.add(preview.envelope);
    syncHouseLighting(preview, M);
  };

  const rebuildKeys = (blend: boolean) => {
    if (blend && cameraOwnerFor(store.getState().journey) === 'director') {
      blendFrom = clonePose(pose);
      blendT = 0;
    }
    director.setKeys(world.keys(focusLot, focusHouse(), portrait));
  };

  // sombra do sol acompanha o terreno em foco (no condomínio cobre o estudo inteiro)
  const aimShadow = () => {
    const sh = world.shadowFor(focusLot);
    rig.sun.target.position.copy(sh.center);
    rig.sun.position.copy(sh.center).addScaledVector(SUN_DIR, 900);
    rig.sun.target.updateMatrixWorld();
    const c = rig.sun.shadow.camera;
    c.left = -sh.half;
    c.right = sh.half;
    c.top = sh.half * 0.92;
    c.bottom = -sh.half * 0.92;
    c.updateProjectionMatrix();
    rig.sun.shadow.needsUpdate = true;
  };
  aimShadow();
  // destaque na GPU: seleção explícita ou, nas jornadas de terreno livre, o terreno em foco
  const highlightId = (s: UiState) => s.selectedLotId ?? (world.highlightFocus ? focusLot.id : null);

  // ---------------- tamanho ----------------
  let W = 1, H = 1;
  const resize = () => {
    const r = canvas.parentElement?.getBoundingClientRect() ?? canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const p = W / H < 0.82;
    if (p !== portrait) {
      portrait = p;
      rebuildKeys(false);
    }
    dirty = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement ?? canvas);

  // ---------------- estado vindo da UI ----------------
  let dirty = true;
  const visibleIds = () => {
    const f = store.getState().filters;
    return new Set(applyFilters(study.lots, f).map((l) => l.id));
  };
  let prev = store.getState();
  lots.setState({ selectedId: highlightId(prev), hoveredId: prev.hoveredLotId, visibleIds: visibleIds() });
  // o contorno âmbar acompanha o lote em foco (selecionado ou, sem seleção, o lote em destaque)
  lots.setSelectionOutline(focusLot);
  rebuildPreview();
  resize();
  rebuildKeys(false);

  let dayNight = store.getState().timeOfDay === 'night' ? 1 : 0;
  let dayNightTarget = dayNight;
  const applyLighting = () => {
    const pre = rig.apply(dayNight, sky, renderer);
    M.interiorCeiling.emissiveIntensity = pre.interior;
    M.interiorFloor.emissiveIntensity = 0.25 + (pre.interior - 0.55) * 0.35;
    M.furniture.emissiveIntensity = 0.15 + (pre.interior - 0.55) * 0.12;
    M.lamp.emissiveIntensity = pre.lamps;
    rig.fog.density *= world.fogScale;
    (scene.background as THREE.Color).copy(rig.fog.color);
    existing.forEach((h) => syncHouseLighting(h, M));
    if (preview) syncHouseLighting(preview, M);
  };
  applyLighting();

  const unsub = store.subscribe(() => {
    const s = store.getState();
    if (s.selectedLotId !== prev.selectedLotId) {
      const lot = s.selectedLotId ? lotById.get(s.selectedLotId) ?? null : null;
      const nextFocus = lot ?? featured();
      lots.setSelectionOutline(nextFocus);
      if (nextFocus.id !== focusLot.id) {
        focusLot = nextFocus;
        world.onFocus(focusLot);
        aimShadow();
        rebuildPreview();
        rebuildKeys(true);
      }
    }
    if (s.selectedLotId !== prev.selectedLotId || s.hoveredLotId !== prev.hoveredLotId || s.filters !== prev.filters) {
      lots.setState({ selectedId: highlightId(s), hoveredId: s.hoveredLotId, visibleIds: visibleIds() });
      dirty = true;
    }
    if (s.scenarioId !== prev.scenarioId) {
      rebuildPreview();
      rebuildKeys(true);
    }
    if (s.timeOfDay !== prev.timeOfDay) {
      dayNightTarget = s.timeOfDay === 'night' ? 1 : 0;
      if (dayNightTarget === 1 && !envNight) envNight = envFor(true);
    }
    if (s.detailOpen !== prev.detailOpen || s.browserOpen !== prev.browserOpen) dirty = true;
    prev = s;
  });

  const setJourney = (e: JourneyEvent) => {
    const cur = store.getState().journey;
    const nxt = nextJourney(cur, e);
    if (nxt) store.setState({ journey: nxt });
    return nxt;
  };

  // ---------------- seleção (raycast) ----------------
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let pointerInside = false;
  let hoverPending = false;
  let down: { x: number; y: number; t: number; type: string } | null = null;
  const pickable = () => {
    const j = store.getState().journey;
    if (j === 'explore') return true;
    if (j !== 'cinematic') return false;
    return sceneAt(J, ts).pickable;
  };
  const setNdc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  const pickAt = (): string | null => {
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(lots.fills, false)[0];
    return hit && hit.faceIndex != null ? lots.lotIdFromFace(hit.faceIndex) : null;
  };
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), type: e.pointerType };
  };
  const onUp = (e: PointerEvent) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const limit = down.type === 'touch' ? 12 : 6;
    const quick = performance.now() - down.t < 700;
    down = null;
    if (moved > limit || !quick || !pickable()) return;
    setNdc(e);
    const id = pickAt();
    if (id) store.setState({ selectedLotId: id, detailOpen: true, hoveredLotId: null });
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    setNdc(e);
    pointerInside = true;
    hoverPending = true;
  };
  const onLeave = () => {
    pointerInside = false;
    if (store.getState().hoveredLotId) store.setState({ hoveredLotId: null });
    canvas.style.cursor = '';
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);

  // ---------------- perda de contexto ----------------
  let lost = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    store.setState({ spatial: 'lost', spatialMessage: 'A cena 3D foi interrompida pelo navegador. Mapa e lista continuam disponíveis.' });
  };
  canvas.addEventListener('webglcontextlost', onLost);

  // ---------------- qualidade medida ----------------
  const frameTimes: number[] = [];
  let measured = 0;
  let qualityNow: QualityTier = tier;
  const adaptQuality = () => {
    if (frameTimes.length < 60) return;
    const sorted = [...frameTimes].sort((a, b) => a - b);
    const med = sorted[Math.floor(sorted.length / 2)];
    frameTimes.length = 0;
    measured++;
    if (med > 40 && dpr > 1) {
      dpr = Math.max(1, dpr - 0.5);
      renderer.setPixelRatio(dpr);
      resize();
    } else if (med > 55 && qualityNow !== 'static') {
      qualityNow = 'static';
      world.setVegDensity(0.55);
      store.setState({ quality: 'static' });
    }
  };

  // ---------------- loop ----------------
  let raf = 0;
  let paused = false;
  let last = performance.now();
  let lastRender = 0;
  let renderedPrevTick = false;
  let firstFrame = false;
  let growth = 0;
  let cut = 0;
  let lastScene = store.getState().scene;
  // sair da cena da construção devolve o modo automático (clique feito antes de a câmera chegar continua valendo)
  const buildScene = sceneAt(J, J.construction[0]).id;
  let worldAnimating = false;
  const lastEye = new THREE.Vector3(Infinity, 0, 0);
  const lastTarget = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const lastShift = { x: 0, y: 0, fov: 0 };
  let shadowDirtyAt = 0;
  let elapsed = 0;

  const insideHouse = (p: THREE.Vector3) => {
    const h = focusHouse();
    return !!h && h.bbox.containsPoint(p);
  };

  const applyPose = (p: Pose, dt: number) => {
    const s = store.getState();
    const desktop = W >= 900 && W / H > 1;
    let sx = p.shiftX;
    let sy = p.shiftY;
    if (s.journey === 'explore' || s.journey === 'tour') {
      sx = 0;
      sy = 0;
    }
    if (desktop && s.detailOpen) sx -= 0.13;
    if (desktop && s.browserOpen) sx += 0.13;
    if (!desktop && s.detailOpen) sy -= 0.2;
    const k = 1 - Math.exp(-dt * 6);
    shiftX += (sx - shiftX) * k;
    shiftY += (sy - shiftY) * k;
    camera.position.copy(p.eye);
    // nunca abaixo do terreno (exceto dentro da casa, onde o piso é o limite)
    if (!insideHouse(camera.position)) {
      const g = heightAt(camera.position.x, -camera.position.z) + 1.4;
      if (camera.position.y < g) camera.position.y = g;
    }
    lookTarget.copy(p.target);
    camera.up.set(0, 1, 0);
    camera.lookAt(lookTarget);
    let projDirty = false;
    if (Math.abs(camera.fov - p.fov) > 0.01) {
      camera.fov = p.fov;
      projDirty = true;
    }
    const above = camera.position.y - heightAt(camera.position.x, -camera.position.z);
    const near = insideHouse(camera.position) ? 0.1 : Math.min(6, Math.max(0.15, above * 0.06));
    if (Math.abs(near - camera.near) / camera.near > 0.15) {
      camera.near = near;
      projDirty = true;
    }
    if (Math.abs(shiftX) > 0.002 || Math.abs(shiftY) > 0.002) {
      camera.setViewOffset(W, H, -shiftX * W, -shiftY * H, W, H);
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    } else if (projDirty) camera.updateProjectionMatrix();
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (lost || disposed) return;
    // palco fora da tela: não desenha (o primeiro quadro sai mesmo assim, para o palco já chegar pronto)
    if (paused && firstFrame) {
      last = now;
      renderedPrevTick = false;
      return;
    }
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    elapsed += dt;
    const s = store.getState();

    // progresso amortecido (ou corte seco com reduced-motion)
    const raw = Math.min(1, Math.max(0, o.getProgress()));
    if (s.reducedMotion) ts = director.holdProgressFor(sceneAt(J, raw).id, raw);
    else {
      let d = (raw - ts) * (1 - Math.exp(-dt * 4.2));
      const maxStep = 0.55 * dt;
      d = Math.max(-maxStep, Math.min(maxStep, d));
      ts += d;
    }
    const sceneDef = sceneAt(J, s.journey === 'cinematic' ? ts : savedTs);
    const sceneNow = sceneDef.id;
    if (sceneNow !== lastScene) {
      // o texto troca pela rolagem bruta e a câmera pelo progresso amortecido: zerar o modo de
      // construção ao ENTRAR desfaria um clique feito antes de a câmera chegar; zera só ao SAIR da cena da construção
      const leftBuild = lastScene === buildScene;
      lastScene = sceneNow;
      store.setState(leftBuild ? { scene: sceneNow, constructionMode: 'auto' } : { scene: sceneNow });
    }

    // dono da câmera
    const owner = cameraOwnerFor(s.journey);
    if (owner === 'director') {
      director.sample(ts, desired);
      if (blendFrom && blendT < 1) {
        blendT = Math.min(1, blendT + dt / 0.9);
        const e = blendT * blendT * (3 - 2 * blendT);
        lerpPose(blendFrom, desired, e, pose);
        if (blendT >= 1) blendFrom = null;
      } else {
        pose.eye.copy(desired.eye);
        pose.target.copy(desired.target);
        pose.fov = desired.fov;
        pose.shiftX = desired.shiftX;
        pose.shiftY = desired.shiftY;
      }
    } else if (owner === 'transition' && trans) {
      trans.step(dt, pose);
      if (trans.done) {
        trans = null;
        const ev = transEvent;
        transEvent = null;
        if (ev === 'exploreReady') {
          camera.position.copy(pose.eye);
          controls.target.copy(pose.target);
          controls.enabled = true;
          controls.update();
        }
        if (ev === 'returned') {
          ts = savedTs;
          blendFrom = null;
        }
        if (ev) setJourney(ev);
      }
    } else if (owner === 'orbit') {
      if (orbitFly) {
        orbitFly.step(dt, pose);
        if (orbitFly.done) {
          orbitFly = null;
          camera.position.copy(pose.eye);
          controls.target.copy(pose.target);
          controls.enabled = true;
        }
      } else {
        controls.update();
        // limita o alvo ao território do estudo
        world.orbit.clamp(controls.target);
        pose.eye.copy(camera.position);
        pose.target.copy(controls.target);
        pose.fov = 40;
        pose.shiftX = 0;
        pose.shiftY = 0;
      }
    } else if (owner === 'tour' && tourTrans) {
      tourTrans.step(dt, pose);
      if (tourTrans.done) tourTrans = null;
    }
    applyPose(pose, dt);

    // camada de lotes: revelação de status no masterplan; sempre visível ao explorar
    const free = s.journey !== 'cinematic' && s.journey !== 'ready' && s.journey !== 'boot';
    const reveal = free ? 1 : smoothstep(J.reveal[0], J.reveal[1], ts);
    lots.setReveal(reveal);
    lots.setEmphasis(reveal);
    lots.setTime(elapsed);

    // construção possível no MESMO lote
    let gTarget: number;
    if (s.constructionMode === 'on') gTarget = 1;
    else if (s.constructionMode === 'off') gTarget = 0;
    else if (free) gTarget = s.journey === 'tour' || s.journey === 'enteringTour' || s.journey === 'leavingTour' ? 1 : 0;
    else gTarget = smoothstep(J.construction[0], J.construction[1], ts);
    const scrollDriven = s.constructionMode === 'auto' && !free;
    const prevGrowth = growth;
    if (scrollDriven) growth = gTarget;
    else growth += Math.sign(gTarget - growth) * Math.min(Math.abs(gTarget - growth), dt * (s.reducedMotion ? 10 : 0.7));
    if (preview) preview.setGrowth(growth);

    // corte da cobertura (planta) — mantido enquanto a câmera estiver dentro da casa
    let cTarget = 0;
    const tourMode = s.journey === 'tour' || s.journey === 'enteringTour' || s.journey === 'leavingTour';
    if (tourMode) {
      const stop = focusHouse()?.stops[s.tourStop];
      cTarget = stop?.cut || !!tourTrans ? 1 : 0;
    } else if (!free) cTarget = smoothstep(J.cutaway[0], J.cutaway[0] + 0.025, ts) * (1 - smoothstep(J.cutaway[1] - 0.01, J.cutaway[1], ts));
    if (insideHouse(camera.position)) cTarget = 1;
    const prevCut = cut;
    cut += Math.sign(cTarget - cut) * Math.min(Math.abs(cTarget - cut), dt * (s.reducedMotion ? 10 : 2.2));
    const fh = focusHouse();
    for (const h of existing) h.setCutaway(h === fh ? cut : 0);
    if (preview) preview.setCutaway(preview === fh ? cut : 0);
    if (Math.abs(prevGrowth - growth) > 1e-4 || Math.abs(prevCut - cut) > 1e-4) {
      dirty = true;
      if (preview) preview.group.traverse((ob) => ((ob as THREE.Mesh).castShadow = false));
      if (fh) fh.roof.traverse((ob) => ((ob as THREE.Mesh).castShadow = false));
      // no começo da mudança o mapa de sombras ainda tem a construção inteira: refaz uma vez sem ela.
      // Sem isso, ao voltar pela implantação a sombra da casa pronta ficava no chão enquanto ela se desfazia.
      if (!shadowDirtyAt) rig.sun.shadow.needsUpdate = true;
      shadowDirtyAt = now;
    } else if (shadowDirtyAt && now - shadowDirtyAt > 220) {
      shadowDirtyAt = 0;
      if (preview && growth > 0.99) preview.group.traverse((ob) => {
        const m = ob as THREE.Mesh;
        if (m.isMesh) m.castShadow = !(m.material as THREE.Material).transparent;
      });
      if (fh && cut < 0.01) fh.roof.traverse((ob) => ((ob as THREE.Mesh).castShadow = (ob as THREE.Mesh).isMesh));
      rig.sun.shadow.needsUpdate = true;
      dirty = true;
    }

    // dia/noite
    if (Math.abs(dayNight - dayNightTarget) > 1e-3) {
      dayNight += Math.sign(dayNightTarget - dayNight) * Math.min(Math.abs(dayNightTarget - dayNight), dt / (s.reducedMotion ? 0.01 : 1.6));
      applyLighting();
      if (Math.abs(dayNight - dayNightTarget) <= 1e-3) scene.environment = (dayNightTarget ? envNight ?? envDay : envDay).texture;
      dirty = true;
    }

    // camadas do mundo ligadas à cena (rota, perímetro, curvas, setores, platô, tráfego)
    const wf: WorldFrame = {
      ts: s.journey === 'cinematic' ? ts : savedTs,
      scene: sceneDef,
      local: localProgress(ts, sceneDef),
      free,
      journey: s.journey,
      focus: focusLot,
      selected: !!s.selectedLotId,
      house: fh,
      growth,
      cut,
      elapsed,
      dt,
      reducedMotion: s.reducedMotion,
      camera,
    };
    if (world.update(wf)) dirty = true;
    worldAnimating = world.animating(wf);

    // marcadores (equipamentos, terrenos, referências): cenas próprias e explorar
    if (poiEls.size !== pois.length) collectPois();
    // faixa livre medida no texto real da cena ativa (relido ao trocar de cena e a cada ~0,5 s):
    // no retrato começa abaixo do texto e termina no selo; no desktop começa à direita da coluna do texto
    if (sceneNow !== copyScene || elapsed - copyReadAt > 0.5) {
      copyScene = sceneNow;
      copyReadAt = elapsed;
      const copy = document.querySelector<HTMLElement>(`section[data-scene="${sceneNow}"] .copy`);
      const flag = document.querySelector<HTMLElement>('.concept-flag');
      const cr = copy?.getBoundingClientRect();
      copyBottom = cr ? cr.bottom : 0;
      copyRight = cr ? cr.right : 0;
      flagTop = flag ? flag.getBoundingClientRect().top : Infinity;
    }
    const v = new THREE.Vector3();
    for (const p of pois) {
      const el = poiEls.get(p.id);
      if (!el) continue;
      const showPois = (s.journey === 'cinematic' && p.scenes.includes(sceneNow)) || s.journey === 'explore';
      if (p.lotId) {
        const sel = p.lotId === focusLot.id ? 'true' : 'false';
        if (el.dataset.selected !== sel) el.dataset.selected = sel;
      }
      const pp = poiPos.get(p.id)!;
      // marcador do terreno acompanha o platô (altura muda na implantação)
      if (p.kind === 'parcel') pp.y = heightAt(p.x, p.y) + p.lift;
      v.copy(pp).project(camera);
      // na jornada o campo do texto fica livre de POIs: terço esquerdo no desktop; topo e coluna direita (ações) no retrato
      const sx = ((v.x + 1) / 2) * W;
      const sy = ((1 - v.y) / 2) * H;
      const wide = W >= 900 && W / H >= 1;
      // a etiqueta é desenhada acima do ponto (~50 px): a margem conta a altura dela
      const portraitTop = Math.max(H * 0.62, copyBottom + 60);
      // desktop: o ponto fica à direita do texto; a margem conta o que a etiqueta ocupa à esquerda do ponto
      // (bolinha de 34 px nos equipamentos; etiqueta centrada, ~180 px, nos terrenos). Em 1280 px a coluna do
      // texto passa de 46% da largura, e a lista de lazer passa até em 1440 px.
      const wideLeft = Math.max(W * 0.46, copyRight + (p.kind === 'parcel' ? 96 : 36));
      const clearOfCopy = s.journey !== 'cinematic' || (wide ? sx > wideLeft && sx < W * 0.86 : sy > portraitTop && sy < flagTop - 8 && sx > 70 && sx < W - 150);
      const vis = showPois && clearOfCopy && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      if (el.dataset.visible !== String(vis)) el.dataset.visible = String(vis);
      if (vis) el.style.transform = `translate3d(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px, 0)`;
    }

    // hover
    if (hoverPending && pointerInside) {
      hoverPending = false;
      const id = pickable() ? pickAt() : null;
      canvas.style.cursor = id ? 'pointer' : '';
      if (id !== store.getState().hoveredLotId) store.setState({ hoveredLotId: id });
    }

    // render sob demanda (pose mudou, estado mudou ou animação)
    const moved =
      lastEye.distanceToSquared(camera.position) > 1e-6 ||
      lastTarget.distanceToSquared(lookTarget) > 1e-6 ||
      Math.abs(shiftX - lastShift.x) > 1e-4 ||
      Math.abs(shiftY - lastShift.y) > 1e-4 ||
      Math.abs(camera.fov - lastShift.fov) > 1e-3;
    const pulsing = !!s.selectedLotId && qualityNow !== 'static' && reveal > 0.5;
    if (dirty || moved || pulsing || worldAnimating || !firstFrame || controls.enabled) {
      lastEye.copy(camera.position);
      lastTarget.copy(lookTarget);
      lastShift.x = shiftX;
      lastShift.y = shiftY;
      lastShift.fov = camera.fov;
      sky.mesh.position.copy(camera.position);
      renderer.render(scene, camera);
      // intervalo só entre quadros desenhados em ticks consecutivos: pausas do render sob demanda
      // não contam, mas quadros lentos de verdade (> 250 ms) contam — são os que pedem menos DPR
      if (renderedPrevTick && lastRender) frameTimes.push(Math.min(2000, now - lastRender));
      renderedPrevTick = true;
      lastRender = now;
      dirty = false;
      if (!firstFrame) {
        firstFrame = true;
        o.onFirstFrame();
      }
      if (o.adaptive !== false && measured < 4) adaptQuality();
    } else renderedPrevTick = false;
  };

  // shaders compilados antes do primeiro quadro visível
  try {
    await renderer.compileAsync(scene, camera);
  } catch {
    /* compileAsync é otimização; segue mesmo sem */
  }
  if (disposed) throw new Error('disposed');
  store.setState({ loadStep: { done: STEPS.length, total: STEPS.length, label: 'Pronto' } });
  raf = requestAnimationFrame(frame);

  const liftFor = (a: Pose, b: Pose) => (insideHouse(a.eye) || insideHouse(b.eye) ? 16 : Math.min(70, a.eye.distanceTo(b.eye) * 0.12));

  const api: Runtime = {
    enterExplore() {
      const s = store.getState();
      if (s.journey !== 'cinematic') return;
      savedTs = ts;
      savedScroll = window.scrollY;
      const dest = world.explorePose(s.selectedLotId ? lotById.get(s.selectedLotId) ?? null : null);
      trans = new Transition(pose, dest, s.reducedMotion ? 0.01 : 1.25, liftFor(pose, dest));
      transEvent = 'exploreReady';
      setJourney('enterExplore');
    },
    leaveExplore() {
      const s = store.getState();
      if (s.journey !== 'explore' && s.journey !== 'enteringExplore') return;
      controls.enabled = false; // desliga o orbit ANTES de devolver a câmera
      orbitFly = null;
      const dest = director.sample(savedTs, emptyPose());
      trans = new Transition(pose, dest, s.reducedMotion ? 0.01 : 1.1, liftFor(pose, dest));
      transEvent = 'returned';
      setJourney('leaveExplore');
      if (Math.abs(window.scrollY - savedScroll) > 2) window.scrollTo({ top: savedScroll, behavior: 'instant' as ScrollBehavior });
    },
    enterTour() {
      const s = store.getState();
      const h = focusHouse();
      if (s.journey !== 'cinematic' || !h) return;
      savedTs = ts;
      savedScroll = window.scrollY;
      store.setState({ tourStop: 0 });
      const first = h.stops[0];
      const a = h.anchors[first.anchor];
      const dest: Pose = { eye: a.eye.clone(), target: a.target.clone(), fov: first.fov, shiftX: 0, shiftY: 0 };
      trans = new Transition(pose, dest, s.reducedMotion ? 0.01 : 1.2, liftFor(pose, dest));
      transEvent = 'tourReady';
      setJourney('enterTour');
    },
    tourGo(i) {
      const s = store.getState();
      const h = focusHouse();
      if (s.journey !== 'tour' || !h) return;
      const n = h.stops.length;
      const idx = (i + n) % n;
      const stop = h.stops[idx];
      const a = h.anchors[stop.anchor];
      const dest: Pose = { eye: a.eye.clone(), target: a.target.clone(), fov: stop.fov, shiftX: 0, shiftY: 0 };
      tourTrans = new Transition(pose, dest, s.reducedMotion ? 0.01 : 1.15, liftFor(pose, dest));
      store.setState({ tourStop: idx });
    },
    leaveTour() {
      const s = store.getState();
      if (s.journey !== 'tour' && s.journey !== 'enteringTour') return;
      tourTrans = null;
      const dest = director.sample(savedTs, emptyPose());
      trans = new Transition(pose, dest, s.reducedMotion ? 0.01 : 1.2, liftFor(pose, dest));
      transEvent = 'returned';
      setJourney('leaveTour');
    },
    zoom(f) {
      if (store.getState().journey !== 'explore') return;
      const dir = camera.position.clone().sub(controls.target);
      const d = THREE.MathUtils.clamp(dir.length() * f, controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).add(dir.setLength(d));
      dirty = true;
    },
    resetExplore() {
      if (store.getState().journey !== 'explore') return;
      const dest = world.explorePose(null);
      controls.enabled = false;
      orbitFly = new Transition(pose, dest, store.getState().reducedMotion ? 0.01 : 1, 0);
    },
    focusLot(id) {
      const lot = lotById.get(id);
      if (!lot || store.getState().journey !== 'explore') return;
      const dest = world.explorePose(lot);
      controls.enabled = false;
      orbitFly = new Transition(pose, dest, store.getState().reducedMotion ? 0.01 : 1, 0);
    },
    focusPoi(id) {
      const p = pois.find((q) => q.id === id);
      if (!p || store.getState().journey !== 'explore') return;
      const t = new THREE.Vector3(p.x, heightAt(p.x, p.y), -p.y);
      const r = p.kind === 'amenity' ? 1 : Math.max(1.5, controls.maxDistance / 900);
      const dest: Pose = { eye: t.clone().add(new THREE.Vector3(55 * r, 60 * r, 70 * r)), target: t, fov: 40, shiftX: 0, shiftY: 0 };
      controls.enabled = false;
      orbitFly = new Transition(pose, dest, store.getState().reducedMotion ? 0.01 : 1, 0);
    },
    projectLot(id) {
      const lot = lotById.get(id);
      if (!lot) return null;
      const v = new THREE.Vector3(lot.centroid[0], heightAt(lot.centroid[0], lot.centroid[1]) + 0.2, -lot.centroid[1]).project(camera);
      const r = canvas.getBoundingClientRect();
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
    },
    info() {
      return {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        programs: renderer.info.programs?.length ?? null,
        dpr,
        quality: qualityNow,
        trees: world.vegCounts,
        lots: lots.lots.length,
        vertical: study.development.vertical,
        study: study.development.slug,
        focusLot: focusLot.id,
        scene: lastScene,
        padAmount: +implantPadAmount().toFixed(3),
        house: focusHouse()?.scenarioId ?? null,
        progress: ts,
        construction: +growth.toFixed(3),
        owner: cameraOwnerFor(store.getState().journey),
        orbitEnabled: controls.enabled,
        frameTimes: [...frameTimes],
        // QA: há transição de câmera em curso (entrar/sair de explorar e tour, troca de parada do tour)
        moving: !!trans || !!tourTrans,
      };
    },
    setActive(on) {
      if (paused === !on) return;
      paused = !on;
      if (on) {
        // volta no ponto da rolagem, sem viajar desde onde parou
        if (store.getState().journey === 'cinematic') ts = Math.min(1, Math.max(0, o.getProgress()));
        dirty = true;
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      unsub();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('webglcontextlost', onLost);
      controls.dispose();
      world.dispose();
      preview?.dispose();
      sky.mesh.geometry.dispose();
      sky.material.dispose();
      Object.values(M).forEach((m) => (m as THREE.Material).dispose());
      envDay.dispose();
      envNight?.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  return api;
  }
}
