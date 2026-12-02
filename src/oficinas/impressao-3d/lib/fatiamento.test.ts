import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alturasCamadas, cortarCamadas, estimarCamadas, medirCamada, type Ajustes } from './fatiamento.ts';
import { planoRolo, gramasPorMetro } from './filamento.ts';
import { crc32, gerar3mf, zipStore } from './projeto3mf.ts';

function bloco(a: number, b: number, c: number): number[] {
  const v = [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, c], [a, 0, c], [a, b, c], [0, b, c]];
  const f = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
  return f.flatMap((t) => t.flatMap((i) => v[i]));
}
const padrao: Ajustes = { h: 0.2, h1: 0.2, paredes: 2, topo: 5, base: 3, preenchimento: 0.15, suporte: false, volumeSobBalancos: 0, vaso: false, saia: 0, borda: 0 };

test('alturas das camadas respeitam a primeira camada e terminam no topo', () => {
  assert.deepEqual(alturasCamadas(1, 0.2, 0.2).map((z) => +z.toFixed(2)), [0.2, 0.4, 0.6, 0.8, 1]);
  assert.equal(alturasCamadas(3.2, 0.2, 0.2).length, 16);
  assert.equal(alturasCamadas(3.2, 0.28, 0.2).length, 12);
});

test('área da camada desconta furos (par-ímpar)', () => {
  const q = (s: number, o = 0) => [o, o, o + s, o, o + s, o + s, o, o + s];
  const m = medirCamada([q(10), q(4, 3)]);
  assert.ok(Math.abs(m.area - 84) < 1e-9, String(m.area));
  assert.ok(Math.abs(m.perimetro - 56) < 1e-9);
});

test('chaveiro 50×22×3,2: ordem de grandeza e efeito de cada ajuste', () => {
  const camadas = cortarCamadas(bloco(50, 22, 3.2), 3.2, 0.2, 0.2);
  const r = estimarCamadas(camadas, padrao);
  assert.ok(r.gramas > 2 && r.gramas < 5, `gramas ${r.gramas}`);
  assert.ok(r.segundos > 180 && r.segundos < 900, `s ${r.segundos}`);
  // peça fina: quase tudo é sólido (topo + base cobrem as 16 camadas)
  assert.ok(r.porTipo.preenchimento.vol < r.porTipo.solido.vol);
  const alto = cortarCamadas(bloco(20, 20, 20), 20, 0.2, 0.2);
  const a = estimarCamadas(alto, padrao);
  assert.ok(estimarCamadas(alto, { ...padrao, preenchimento: 0.8 }).gramas > a.gramas);
  assert.ok(estimarCamadas(cortarCamadas(bloco(20, 20, 20), 20, 0.12, 0.2), padrao).segundos > a.segundos);
  assert.ok(estimarCamadas(alto, { ...padrao, paredes: 6 }).porTipo.interno.vol > a.porTipo.interno.vol);
  const vaso = estimarCamadas(alto, { ...padrao, vaso: true });
  assert.equal(vaso.porTipo.preenchimento.vol, 0);
  assert.ok(estimarCamadas(alto, { ...padrao, borda: 5 }).porTipo.borda.vol > 0);
});

test('rolo de 1 kg de PLA 1,75 mm tem ≈ 335 m', () => {
  const p = planoRolo({ pesoRolo: 1000, densidade: 1.24, diametro: 1.75, gramasPeca: 4, quantidade: 30 });
  assert.ok(Math.abs(p.metrosRolo - 335) < 2, String(p.metrosRolo));
  assert.equal(p.gTotal, 120);
  assert.ok(Math.abs(p.pctTotal - 12) < 1e-9);
  assert.equal(p.pecasPorRolo, 250);
  assert.ok(Math.abs(p.sobraG - 880) < 1e-9);
  assert.ok(gramasPorMetro(1.24, 2.85) > gramasPorMetro(1.24, 1.75));
});

test('zip: CRC32 conhecido e diretório central apontando para os arquivos', () => {
  assert.equal(crc32(new TextEncoder().encode('hello')), 0x3610a686);
  const z = zipStore([{ nome: 'a.txt', dados: new TextEncoder().encode('oi') }]);
  const dv = new DataView(z.buffer);
  assert.equal(dv.getUint32(0, true), 0x04034b50);
  const fim = z.length - 22;
  assert.equal(dv.getUint32(fim, true), 0x06054b50);
  assert.equal(dv.getUint32(dv.getUint32(fim + 16, true), true), 0x02014b50);
});

test('3MF: vértices repetidos são unidos e os ajustes vão no objeto', () => {
  const z = gerar3mf(bloco(10, 10, 2), 'Teste', { wall_loops: '3' });
  const txt = new TextDecoder().decode(z);
  assert.equal((txt.match(/<vertex /g) ?? []).length, 8);
  assert.equal((txt.match(/<triangle /g) ?? []).length, 12);
  assert.ok(txt.includes('<metadata key="wall_loops" value="3"/>'));
});
