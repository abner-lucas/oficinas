import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALT_CAMADA, BICO_Y, CAMADAS, DURACAO_CICLO, ESTADO_FINAL, estadoEm } from './impressoraAnim.ts';

test('o fio depositado nunca passa de onde o bico está (camada atual)', () => {
  for (let t = 0; t < DURACAO_CICLO * 0.8; t += 0.05) {
    const e = estadoEm(t);
    if (!e.extrudindo) continue;
    const atual = e.depositado.findLastIndex((c) => c.length);
    const ultimo = e.depositado[atual].at(-1)!;
    assert.ok(Math.abs(ultimo[0] - e.cabecoteX) < 0.01 || Math.abs(ultimo[1] - e.cabecoteX) < 0.01, `t=${t}`);
  }
});

test('a camada sendo impressa encosta na ponta do bico', () => {
  const e = estadoEm(0.5);
  assert.ok(e.extrudindo);
  const atual = e.depositado.findLastIndex((c) => c.length);
  assert.ok(Math.abs(e.mesaY - (atual + 1) * ALT_CAMADA - BICO_Y) < 1e-6);
});

test('no fim a peça está completa e o consumo só cresce durante a impressão', () => {
  const f = ESTADO_FINAL();
  f.depositado.forEach((c, i) => {
    const total = c.reduce((s, [a, b]) => s + b - a, 0);
    const esperado = CAMADAS[i].reduce((s, [a, b]) => s + b - a, 0);
    assert.ok(Math.abs(total - esperado) < 0.01, `camada ${i}`);
  });
  let antes = 0;
  for (let t = 0; t < DURACAO_CICLO * 0.8; t += 0.1) {
    const c = estadoEm(t).consumido;
    assert.ok(c >= antes - 1e-9);
    antes = c;
  }
});
