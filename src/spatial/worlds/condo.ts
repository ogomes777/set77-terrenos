import * as THREE from 'three';
import type { Lot, Masterplan } from '@/domain/types';
import { buildPois } from '@/features/journey/pois';
import { configureLand, configurePads, heightAt } from '../terrain-height';
import { buildTerrain } from '../world/terrain';
import { buildSite, sitePads } from '../world/site';
import { buildLotsLayer } from '../world/lots-layer';
import { buildHouse, type HouseBuild } from '../world/houses';
import { buildVegetation } from '../world/vegetation';
import { buildKeys, explorePose } from '../camera/keyframes';
import type { WorldBuildCtx, WorldKit } from './types';

// Mundo do condomínio: as peças da v0.1 (relevo com platôs, vias, equipamentos,
// lotes por quadra, casas existentes e vegetação) atrás do contrato comum.

export async function createCondoWorld(plan: Masterplan, ctx: WorldBuildCtx): Promise<WorldKit> {
  const { scene, M, tier } = ctx;
  await ctx.step(0);
  configureLand(null);
  configurePads(sitePads(plan)); // platôs antes de qualquer consulta de altura
  const terrain = buildTerrain(tier);
  scene.add(terrain.group);

  await ctx.step(1);
  const site = buildSite(plan, M);
  scene.add(site.group);

  await ctx.step(2);
  const lots = buildLotsLayer(plan.lots, { origin: plan.site.gate });
  scene.add(lots.group);

  await ctx.step(3);
  const lotById = new Map(plan.lots.map((l) => [l.id, l]));
  const existing: HouseBuild[] = plan.buildings.map((b) => buildHouse(lotById.get(b.lotId)!, plan, b.scenarioId, M, { preview: false }));
  existing.forEach((h) => scene.add(h.group));

  await ctx.step(4);
  const veg = buildVegetation(plan, tier === 'full' ? 7000 : tier === 'balanced' ? 4200 : 2200);
  scene.add(veg.group);

  await ctx.step(5);
  return {
    lots,
    existing,
    markers: buildPois(plan),
    get vegCounts() {
      return veg.counts;
    },
    setVegDensity: (f) => veg.setDensity(f),
    makeBuild(lot: Lot, scenarioId: string) {
      const scenario = plan.scenarios.find((x) => x.id === scenarioId);
      if (!scenario || !scenario.compatibleLotIds.includes(lot.id)) return null;
      return buildHouse(lot, plan, scenario.id, M, { preview: true });
    },
    keys: (lot, house, portrait) => buildKeys(plan, lot, house, portrait),
    explorePose,
    orbit: {
      minDistance: 18,
      maxDistance: 1100,
      clamp(t) {
        t.x = Math.max(-420, Math.min(420, t.x));
        t.z = Math.max(-330, Math.min(300, t.z));
        t.y = heightAt(t.x, -t.z);
      },
    },
    // sombra fixa sobre o condomínio inteiro (como na v0.1)
    shadowFor: () => ({ center: new THREE.Vector3(0, 0, 40), half: 360 }),
    fogScale: 1,
    highlightFocus: false,
    far: 9000,
    onFocus() {},
    update: () => false,
    animating: () => false,
    dispose() {
      lots.dispose();
      site.dispose();
      veg.dispose();
      existing.forEach((h) => h.dispose());
      terrain.group.traverse((ob) => (ob as THREE.Mesh).geometry?.dispose());
      terrain.material.dispose();
    },
  };
}
