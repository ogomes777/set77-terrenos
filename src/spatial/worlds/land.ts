import * as THREE from 'three';
import type { LandStudy, Lot, Vec2 } from '@/domain/types';
import { buildMarkers } from '@/features/journey/pois';
import { localProgress, sceneById, type SceneDef } from '@/features/journey/shots';
import { configureLand, configurePads, heightAt, heightNoPad, setImplantPad, setImplantPadAmount } from '../terrain-height';
import { buildTerrain, type TerrainSpec } from '../world/terrain';
import { createLandField } from '../world/land-field';
import { buildLandSite } from '../world/land-site';
import { buildLotsLayer } from '../world/lots-layer';
import { buildLandVegetation } from '../world/land-vegetation';
import { buildTypology, floorLiftFor } from '../world/typologies';
import { ease, type HouseBuild } from '../world/building-kit';
import { contourLines, groundLabel, routeRibbon, sectorsLayer, traffic } from '../world/land-overlays';
import { offsetPolyline } from '../world/drape';
import { formatArea } from '@/domain/lots';
import { accessRoute, lotRadius } from './route';
import { landExplorePose, landKeys } from './land-keys';
import type { WorldBuildCtx, WorldFrame, WorldKit } from './types';

// Mundo dos terrenos livres (natureza, industrial, grandes áreas): relevo próprio,
// estradas e água do estudo, terrenos sem quadra, platô de implantação que aparece,
// construção conceitual por tipologia e camadas de leitura sincronizadas às cenas.

interface Tuning {
  margin: number; // transição do platô (m)
  lotsLift: number;
  outline: number;
  routeWidth: number;
  routeLift: number;
  dash: number;
  shadowHalf: number;
  fog: number;
  minD: number;
  far: number;
}

const TUNING: Record<'nature' | 'industrial' | 'estates', Tuning> = {
  nature: { margin: 14, lotsLift: 0.3, outline: 1.1, routeWidth: 2.4, routeLift: 0.7, dash: 0, shadowHalf: 170, fog: 0.72, minD: 14, far: 12000 },
  industrial: { margin: 34, lotsLift: 0.4, outline: 2.4, routeWidth: 5, routeLift: 0.9, dash: 14, shadowHalf: 340, fog: 0.62, minD: 30, far: 12000 },
  estates: { margin: 22, lotsLift: 1.0, outline: 5, routeWidth: 4.2, routeLift: 1.3, dash: 0, shadowHalf: 220, fog: 0.3, minD: 24, far: 16000 },
};

/** Cota do platô: média do relevo no centro e nos cantos (corte e aterro equilibrados, conceitual). */
export function padLevel(lot: Lot): number {
  const im = lot.implant;
  if (!im) return heightNoPad(lot.centroid[0], lot.centroid[1]);
  const [fx, fy] = im.facing;
  const ux = fy, uy = -fx;
  let s = heightNoPad(im.x, im.y) * 2;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x = im.x + ux * a * im.pad.w * 0.5 + fx * b * im.pad.d * 0.5;
    const y = im.y + uy * a * im.pad.w * 0.5 + fy * b * im.pad.d * 0.5;
    s += heightNoPad(x, y);
  }
  return s / 6;
}

export async function createLandWorld(study: LandStudy, ctx: WorldBuildCtx): Promise<WorldKit> {
  const { scene, M, tier, journey: J } = ctx;
  const v = study.development.vertical as 'nature' | 'industrial' | 'estates';
  const T = TUNING[v] ?? TUNING.nature;
  const land = study.land;
  const ex = land.extent;
  const span = Math.max(ex.x1 - ex.x0, ex.y1 - ex.y0);
  const disposables: { dispose(): void }[] = [];

  // ---------------- relevo
  await ctx.step(0);
  configurePads([]);
  configureLand(land);
  const field = createLandField(study);
  const step = Math.max(4, span / (tier === 'full' ? 320 : 260));
  const innerStep = Math.round(step * 2) / 2;
  const pad = 60;
  const inner = { x0: Math.floor((ex.x0 - pad) / innerStep) * innerStep, y0: Math.floor((ex.y0 - pad) / innerStep) * innerStep, x1: 0, y1: 0 };
  inner.x1 = inner.x0 + Math.ceil((ex.x1 + pad - inner.x0) / innerStep) * innerStep;
  inner.y1 = inner.y0 + Math.ceil((ex.y1 + pad - inner.y0) / innerStep) * innerStep;
  const outerHalf = Math.max(3600, span * 2);
  const spec: TerrainSpec = { inner, innerStep, outerHalf, outerStep: Math.round(outerHalf / 110), colorAt: field.colorAt };
  const terrain = buildTerrain(tier, spec);
  scene.add(terrain.group);

  // ---------------- estradas, água, porteiras, núcleo urbano
  await ctx.step(1);
  const site = buildLandSite(study, M);
  scene.add(site.group);

  // ---------------- terrenos (sem quadra)
  await ctx.step(2);
  const origin: Vec2 = land.landmarks[0] ? [land.landmarks[0].x, land.landmarks[0].y] : [ex.x0, ex.y0];
  const lots = buildLotsLayer(study.lots, {
    origin,
    cell: innerStep,
    align: [inner.x0, inner.y0],
    fillLift: T.lotsLift,
    outlineLift: T.lotsLift + 0.25,
    outlineWidth: T.outline,
    concept: true,
  });
  scene.add(lots.group);
  const lotById = new Map(study.lots.map((l) => [l.id, l]));
  const existing: HouseBuild[] = study.buildings
    .map((b) => {
      const lot = lotById.get(b.lotId);
      const sc = study.scenarios.find((s) => s.id === b.scenarioId);
      if (!lot?.implant || !sc) return null;
      return buildTypology(lot, sc, padLevel(lot) + floorLiftFor(sc.typology ?? sc.id), M, { preview: false });
    })
    .filter((h): h is HouseBuild => !!h);
  existing.forEach((h) => scene.add(h.group));

  // ---------------- vegetação
  await ctx.step(3);
  const budget = tier === 'full' ? 9000 : tier === 'balanced' ? 5600 : 3000;
  const veg = buildLandVegetation(study, field, budget);
  scene.add(veg.group);

  // ---------------- camadas do estudo
  await ctx.step(4);
  const overlays = new THREE.Group();
  overlays.name = 'study-overlays';
  scene.add(overlays);
  const sectors = study.sectors.length ? sectorsLayer(study.sectors, lots.indexOf, innerStep, [inner.x0, inner.y0]) : null;
  if (sectors) {
    overlays.add(sectors.object);
    disposables.push(sectors);
  }
  let flow: ReturnType<typeof traffic> | null = null;
  const highway = land.roads.find((r) => r.kind === 'highway');
  if (highway) {
    const tm = M.truck;
    const cm = M.claddingDark ?? M.truck;
    flow = traffic(
      [
        { pts: offsetPolyline(highway.points, -highway.width * 0.22), speed: 22, count: 7, kind: 'truck' },
        { pts: offsetPolyline(highway.points, highway.width * 0.22).reverse(), speed: 24, count: 7, kind: 'truck' },
        { pts: offsetPolyline(highway.points, -highway.width * 0.36), speed: 30, count: 10, kind: 'car' },
        { pts: offsetPolyline(highway.points, highway.width * 0.36).reverse(), speed: 31, count: 10, kind: 'car' },
      ],
      { truck: tm, car: cm },
    );
    overlays.add(flow.object);
    disposables.push(flow);
  }

  // camadas que dependem do terreno em foco
  let focus: Lot = lotById.get(study.development.featuredLotId)!;
  let route: Vec2[] = [];
  let routeFx: ReturnType<typeof routeRibbon> | null = null;
  let perimeter: ReturnType<typeof routeRibbon> | null = null;
  let contours: ReturnType<typeof contourLines> | null = null;
  let label: ReturnType<typeof groundLabel> | null = null;
  let dockFlow: ReturnType<typeof traffic> | null = null;
  let level = 0;
  let padBox: { x0: number; y0: number; x1: number; y1: number } | null = null;
  let padAmount = -1;

  const dropFocusLayers = () => {
    for (const o of [routeFx, perimeter, contours, label, dockFlow]) {
      if (!o) continue;
      overlays.remove(o.object);
      o.dispose();
    }
    routeFx = perimeter = contours = label = dockFlow = null;
  };

  const focusLayers = (lot: Lot) => {
    dropFocusLayers();
    route = accessRoute(study, lot);
    if (route.length > 1) {
      routeFx = routeRibbon(route, { width: T.routeWidth, lift: T.routeLift, dash: T.dash, noPad: true });
      overlays.add(routeFx.object);
    }
    if (lot.boundary) {
      if (v === 'estates') {
        perimeter = routeRibbon(lot.boundary, { width: T.outline * 1.4, lift: T.lotsLift + 0.5, closed: true, color: '#F3BE6E' });
        overlays.add(perimeter.object);
      }
      if (v === 'nature') {
        contours = contourLines(lot.boundary, 2, Math.max(2, innerStep * 0.6));
        overlays.add(contours.object);
      }
      if (v === 'industrial' || v === 'estates') {
        const R = lotRadius(lot);
        const f = lot.implant?.facing ?? lot.frontDir;
        // nome assentado ao longo da frente (legível do ponto de vista da câmera aérea)
        const rot = Math.atan2(-f[0], f[1]) + Math.PI;
        const at: Vec2 = v === 'industrial' ? [lot.centroid[0] + f[0] * R * 0.15, lot.centroid[1] + f[1] * R * 0.15] : lot.centroid;
        label = groundLabel(lot.label ? `${lot.code} · ${lot.label}` : lot.code, lot.areaM2 != null ? formatArea(lot.areaM2) : '', at[0], at[1], Math.min(R * 1.25, v === 'estates' ? 900 : 300), rot);
        overlays.add(label.object);
      }
    }
    if (v === 'industrial' && route.length > 1 && lot.implant) {
      const im = lot.implant;
      const dock: Vec2 = [im.x + im.facing[0] * (im.pad.d * 0.5 - 12), im.y + im.facing[1] * (im.pad.d * 0.5 - 12)];
      dockFlow = traffic([{ pts: [...route, dock], speed: 9, count: 3, kind: 'truck' }], { truck: M.truck, car: M.truck });
      overlays.add(dockFlow.object);
    }
  };

  const applyPad = (lot: Lot, amount: number) => {
    const im = lot.implant;
    const old = padBox;
    if (!im) {
      setImplantPad(null);
      padBox = null;
    } else {
      level = padLevel(lot);
      const rot = Math.atan2(-im.facing[0], im.facing[1]);
      setImplantPad({ cx: im.x, cy: im.y, w: im.pad.w, d: im.pad.d, rot, margin: T.margin, level }, amount);
      field.setPad({ cx: im.x, cy: im.y, w: im.pad.w, d: im.pad.d, c: Math.cos(rot), s: Math.sin(rot) });
      const r = Math.hypot(im.pad.w, im.pad.d) / 2 + T.margin + innerStep;
      padBox = { x0: im.x - r, y0: im.y - r, x1: im.x + r, y1: im.y + r };
    }
    if (old) terrain.updateWindow(old.x0, old.y0, old.x1, old.y1);
    if (padBox) terrain.updateWindow(padBox.x0, padBox.y0, padBox.x1, padBox.y1);
    padAmount = amount;
  };

  applyPad(focus, 0);
  focusLayers(focus);

  await ctx.step(5);

  // cena de referência por papel (ids diferem por vertente)
  const S = (id: string) => sceneById(J, id);
  const roles = {
    access: S('access'),
    afterAccess: v === 'industrial' ? S('frontage') : v === 'nature' ? S('plots') : S('implant'),
    choose: S(J.chooseScene),
    relief: S('relief'),
    perimeter: v === 'industrial' ? S('perimeter') : S('limits'),
    sectors: S('sectors'),
    implant: S('implant'),
    circulation: S('circulation'),
  };
  /** 0..1 dentro da cena `s` no progresso ts (0 antes, 1 depois). */
  const within = (s: SceneDef | null, ts: number) => (s ? localProgress(ts, s) : 0);
  const between = (s: SceneDef | null, ts: number) => !!s && ts >= s.range[0] && ts < s.range[1];

  const fade = new Map<string, number>();
  const changed = (key: string, val: number) => {
    const prev = fade.get(key);
    if (prev !== undefined && Math.abs(prev - val) < 1e-3) return false;
    fade.set(key, val);
    return true;
  };

  return {
    lots,
    existing,
    markers: buildMarkers(study),
    get vegCounts() {
      return veg.counts;
    },
    setVegDensity: (f) => veg.setDensity(f),
    makeBuild(lot, scenarioId) {
      const sc = study.scenarios.find((s) => s.id === scenarioId);
      if (!sc || !sc.compatibleLotIds.includes(lot.id) || !lot.implant) return null;
      const lv = lot.id === focus.id ? level : padLevel(lot);
      return buildTypology(lot, sc, lv + floorLiftFor(sc.typology ?? sc.id), M, { preview: true });
    },
    keys: (lot, house, portrait) => landKeys(study, lot, house, portrait, lot.id === focus.id ? level : padLevel(lot), lot.id === focus.id ? route : accessRoute(study, lot)),
    explorePose: (lot) => landExplorePose(study, lot),
    orbit: {
      minDistance: T.minD,
      maxDistance: span * 1.35,
      clamp(t) {
        t.x = Math.max(ex.x0, Math.min(ex.x1, t.x));
        t.z = Math.max(-ex.y1, Math.min(-ex.y0, t.z));
        t.y = heightAt(t.x, -t.z);
      },
    },
    shadowFor(lot) {
      const im = lot.implant;
      const x = im ? im.x : lot.centroid[0], y = im ? im.y : lot.centroid[1];
      return { center: new THREE.Vector3(x, lot.id === focus.id ? level : padLevel(lot), -y), half: T.shadowHalf };
    },
    fogScale: T.fog,
    highlightFocus: true,
    far: T.far,
    onFocus(lot) {
      if (lot.id === focus.id) return;
      focus = lot;
      applyPad(lot, Math.max(0, padAmount));
      focusLayers(lot);
      fade.clear();
    },
    update(f: WorldFrame) {
      const { ts } = f;
      let dirty = false;
      const guided = !f.free;
      // platô aparece com o começo da construção (antes do arame)
      const amount = ease(f.growth, 0, 0.28);
      if (Math.abs(amount - padAmount) > 2e-3 || (amount === 0 && padAmount > 0) || (amount === 1 && padAmount < 1)) {
        setImplantPadAmount(amount);
        padAmount = amount;
        if (padBox) terrain.updateWindow(padBox.x0, padBox.y0, padBox.x1, padBox.y1);
        dirty = true;
      }
      // o preenchimento do terreno em foco sai de baixo do platô
      if (changed('selFill', 1 - amount * 0.9)) {
        lots.setSelectedFill(1 - amount * 0.9);
        dirty = true;
      }

      // rota de acesso: desenha na cena de acesso, some na seguinte
      if (routeFx) {
        let draw = 0, op = 0;
        if (guided && roles.access) {
          if (between(roles.access, ts)) {
            draw = ease(within(roles.access, ts), 0.04, 0.82);
            op = 1;
          } else if (ts >= roles.access.range[1]) {
            draw = 1;
            op = between(roles.afterAccess, ts) ? 1 - ease(within(roles.afterAccess, ts), 0.1, 0.6) : 0;
          }
        } else if (f.journey === 'explore') {
          draw = 1;
          op = 0.75;
        }
        routeFx.set(draw, op, f.elapsed);
        if (changed('route', draw * 10 + op) || (T.dash > 0 && op > 0)) dirty = true;
      }

      // perímetro percorrido (grandes áreas): limites → setores → some no acesso
      if (perimeter) {
        let draw = 0, op = 0;
        if (guided && roles.perimeter) {
          if (between(roles.perimeter, ts)) {
            draw = ease(within(roles.perimeter, ts), 0.04, 0.7);
            op = 1;
          } else if (ts >= roles.perimeter.range[1]) {
            draw = 1;
            op = ts < (roles.access?.range[1] ?? 1) ? 1 - 0.55 * ease(within(roles.sectors, ts), 0, 1) - 0.45 * ease(within(roles.access, ts), 0, 0.6) : 0;
          }
        } else if (f.free) {
          draw = 1;
          op = 0.85;
        }
        perimeter.set(draw, op);
        if (changed('perim', draw * 10 + op)) dirty = true;
      }

      // crescimento do polígono do centro (industrial, V02)
      if (v === 'industrial') {
        let g = 1;
        if (guided && roles.perimeter && between(roles.perimeter, ts)) g = ease(within(roles.perimeter, ts), 0.05, 0.55);
        else if (guided && roles.perimeter && ts < roles.perimeter.range[0]) g = 0;
        if (changed('grow', g)) {
          lots.setGrow(g);
          dirty = true;
        }
      }

      // curvas de nível (natureza, cena do relevo)
      if (contours) {
        let op = 0;
        if (guided && roles.relief) {
          if (between(roles.relief, ts)) op = ease(within(roles.relief, ts), 0.02, 0.35);
          else if (between(roles.implant, ts)) op = 1 - ease(within(roles.implant, ts), 0, 0.25);
        }
        contours.set(op * 0.9);
        if (changed('contours', op)) dirty = true;
      }

      // nome no chão
      if (label) {
        let op = 0;
        if (guided && roles.perimeter) {
          if (between(roles.perimeter, ts)) op = ease(within(roles.perimeter, ts), v === 'estates' ? 0.62 : 0.4, v === 'estates' ? 0.85 : 0.65);
          else if (v === 'estates' && between(roles.sectors, ts)) op = 1 - ease(within(roles.sectors, ts), 0, 0.3);
          else if (v === 'industrial' && between(roles.implant, ts)) op = 1 - ease(within(roles.implant, ts), 0, 0.2);
        }
        label.set(op * 0.95);
        if (changed('label', op)) dirty = true;
      }

      // setores (grandes áreas)
      if (sectors) {
        let r = 0;
        if (guided && roles.sectors) {
          if (between(roles.sectors, ts)) r = ease(within(roles.sectors, ts), 0.03, 0.4);
          else if (between(roles.access, ts)) r = 1 - 0.5 * ease(within(roles.access, ts), 0, 0.5);
          else if (between(roles.implant, ts)) r = 0.5 * (1 - ease(within(roles.implant, ts), 0, 0.3));
        } else if (f.journey === 'explore') r = 0.8;
        const fi = lots.indexOf.get(focus.id) ?? -1;
        sectors.set(r, between(roles.sectors, ts) && f.selected ? fi : -1);
        if (changed('sectors', r)) dirty = true;
      }

      // tráfego ilustrativo (industrial)
      if (flow) {
        const t = f.reducedMotion ? 0 : f.elapsed;
        flow.update(t);
      }
      if (dockFlow) {
        const show = guided ? between(roles.circulation, ts) : f.journey === 'explore';
        dockFlow.setVisible(show);
        if (show) dockFlow.update(f.reducedMotion ? 4 : f.elapsed);
        if (changed('dock', show ? 1 : 0)) dirty = true;
      }
      return dirty;
    },
    animating(f) {
      if (f.reducedMotion) return false;
      if (flow && (f.free || f.ts < 0.4 || between(roles.circulation, f.ts) || f.ts > 0.78)) return true;
      if (routeFx && T.dash > 0 && roles.access && f.ts > roles.access.range[0] && f.ts < (roles.afterAccess?.range[1] ?? 0)) return true;
      return false;
    },
    dispose() {
      dropFocusLayers();
      disposables.forEach((d) => d.dispose());
      lots.dispose();
      site.dispose();
      veg.dispose();
      existing.forEach((h) => h.dispose());
      terrain.group.traverse((ob) => (ob as THREE.Mesh).geometry?.dispose());
      terrain.material.dispose();
      setImplantPad(null);
      configureLand(null);
    },
  };
}
