import { describe, expect, it } from 'vitest';
import { DEMO_MASTERPLAN as plan } from '@/adapters/demo/repository';
import { LAKE, configurePads, heightAt, lakeLevel } from '@/spatial/terrain-height';
import { sitePads } from '@/spatial/world/site';

describe('relevo conceitual', () => {
  it('platôs deixam quadras e piscinas niveladas', () => {
    configurePads(sitePads(plan));
    for (const id of ['society', 'futsal', 'volei', 'beach-tenis', 'piscina-olimpica-1']) {
      const f = plan.amenities.find((a) => a.id === id)!.footprint;
      const hs = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0, 0]].map(([dx, dy]) => heightAt(f.cx + dx * f.w, f.cy + dy * f.d));
      expect(Math.max(...hs) - Math.min(...hs), id).toBeLessThan(0.05);
    }
    configurePads([]);
  });
  it('a margem do lago fica acima do nível da água', () => {
    const wl = lakeLevel();
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const x = LAKE.cx + Math.cos(a) * LAKE.rx * 1.2;
      const y = LAKE.cy + Math.sin(a) * LAKE.ry * 1.2;
      expect(heightAt(x, y)).toBeGreaterThan(wl);
    }
    expect(heightAt(LAKE.cx, LAKE.cy)).toBeLessThan(wl);
  });
});
