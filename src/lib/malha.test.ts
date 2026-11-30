import { test } from 'node:test';
import assert from 'node:assert/strict';
import { area, balancos, caixa, contornos, normalDeitar, volume } from './malha.ts';
import { estimar } from './estimativa.ts';

/** Caixa sólida [0,a]×[0,b]×[0,c] com normais para fora */
function cubo(a: number, b: number, c: number, z0 = 0): number[] {
  const v = [
    [0, 0, z0], [a, 0, z0], [a, b, z0], [0, b, z0],
    [0, 0, z0 + c], [a, 0, z0 + c], [a, b, z0 + c], [0, b, z0 + c],
  ];
  const f = [
    [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4],
    [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7],
  ];
  return f.flatMap((t) => t.flatMap((i) => v[i]));
}

test('volume, área e caixa de um bloco 20×10×5', () => {
  const m = cubo(20, 10, 5);
  assert.ok(Math.abs(volume(m) - 1000) < 1e-6);
  assert.ok(Math.abs(area(m) - 700) < 1e-6);
  assert.deepEqual(caixa(m).max, [20, 10, 5]);
});

test('bloco apoiado na mesa não tem balanço; uma laje no ar tem', () => {
  assert.equal(balancos(cubo(10, 10, 10)).areaProjetada, 0);
  const laje = [...cubo(4, 4, 10), ...cubo(20, 20, 2, 10)];
  const b = balancos(laje);
  assert.ok(b.areaProjetada > 390 && b.areaProjetada <= 400, String(b.areaProjetada));
});

test('deitar escolhe a maior face de apoio (a base 20×10, não a lateral)', () => {
  const n = normalDeitar(cubo(20, 10, 5));
  assert.deepEqual(n.map(Math.round), [0, 0, -1]);
});

test('corte no meio do bloco dá um contorno fechado com o perímetro certo', () => {
  const c = contornos(cubo(20, 10, 5), 2.5);
  assert.equal(c.length, 1);
  let per = 0;
  for (let i = 2; i < c[0].length; i += 2) per += Math.hypot(c[0][i] - c[0][i - 2], c[0][i + 1] - c[0][i - 1]);
  assert.ok(Math.abs(per - 60) < 0.01, String(per));
});

test('estimativa: mais preenchimento gasta mais; camada fina demora mais', () => {
  const g = { volume: 8000, area: 2400, altura: 20, volumeSobBalancos: 0 };
  const base = { alturaCamada: 0.2, paredes: 3, preenchimento: 0.15, suportes: false };
  const a = estimar(g, base);
  assert.ok(estimar(g, { ...base, preenchimento: 0.8 }).gramas > a.gramas);
  assert.ok(estimar(g, { ...base, alturaCamada: 0.12 }).minutos > a.minutos);
  assert.equal(a.camadas, 100);
  // Tag 50×22×3.2: alguns minutos e poucos gramas
  const tag = estimar({ volume: 3400, area: 2700, altura: 3.2, volumeSobBalancos: 0 }, base);
  assert.ok(tag.minutos > 3 && tag.minutos < 7 && tag.gramas > 3 && tag.gramas < 6, JSON.stringify(tag));
});
