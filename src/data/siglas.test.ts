import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SIGLAS, partesComSiglas } from './siglas.ts';

const siglas = (t: string) => partesComSiglas(t).filter((p) => typeof p !== 'string').map((p) => (p as { sigla: string }).sigla);

test('marca siglas como palavra inteira, inclusive depois de ponto', () => {
  assert.deepEqual(siglas('Baixe o .STL ou o 3MF e imprima em PLA na mesa PEI.'), ['STL', '3MF', 'PLA', 'PEI']);
  assert.deepEqual(siglas('O fatiador gera o G-code.'), ['G-code']);
});

test('não marca pedaços de outras palavras nem siglas desligadas', () => {
  assert.deepEqual(siglas('PLACA, CADEIRA, PASTA, PLA-CF, STEPS, impressão 3D'), []);
  assert.deepEqual(siglas('ÉPLA'), []);
});

test('o texto é preservado ao juntar os trechos', () => {
  const t = 'Breves (PA): IFPA, arquivo .3MF e tubo de PTFE.';
  assert.equal(partesComSiglas(t).map((p) => (typeof p === 'string' ? p : p.sigla)).join(''), t);
});

test('toda sigla tem significado e explicação, sem repetição', () => {
  const vistos = new Set<string>();
  for (const s of SIGLAS) {
    assert.ok(s.extenso && s.explica, s.sigla);
    assert.ok(!vistos.has(s.sigla), `repetida: ${s.sigla}`);
    vistos.add(s.sigla);
  }
});
