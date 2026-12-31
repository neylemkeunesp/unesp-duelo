import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createGame, startChoosing, playRound, continueAfterReveal,
  getTieContenders, checkGameOver, formatValue,
} from './rules.js';

const data = JSON.parse(fs.readFileSync(new URL('../data/cards.json', import.meta.url), 'utf8'));
const ATTRS = data.attributes; // cursos(high), fundacao(low), concorrencia(high), pos(high), dist(high)

function card(id, letter, values, extra = {}) {
  return {
    id, group: Number(id[0]), letter, isTrunfo: false,
    name: `Unidade ${id}`, city: 'Cidade', version: 'SIG', year: 1976, emoji: '🏫',
    values: { cursos: 4, fundacao: 1976, concorrencia: 10, pop: 100000, dist: 200, ...values },
    ...extra,
  };
}

function totalCards(state) {
  return state.players.reduce((sum, p) => sum + p.pile.length, 0) + state.pile.length;
}

function fixedRng(value = 0) {
  return () => value;
}

function setup(piles, options = {}) {
  const names = piles.map((_, i) => `J${i + 1}`);
  const s = createGame(names, piles.flat(), fixedRng(0), options);
  s.players.forEach((p, i) => { p.pile = piles[i].slice(); });
  s.currentPlayerIndex = 0;
  s.phase = 'choose';
  return s;
}

test('card data has 36 unique cards (34 units + Reitoria + TRUNFO), 9 groups A-D, 1 TRUNFO at 1D, logos on disk', () => {
  assert.equal(data.cards.length, 36);
  assert.equal(new Set(data.cards.map((c) => c.id)).size, data.cards.length);
  assert.equal(data.attributes.length, 5);
  assert.equal(data.cards.filter((c) => c.isTrunfo).length, 1);
  assert.equal(data.cards.find((c) => c.isTrunfo).id, '1D');
  assert.equal(data.attributes.find((a) => a.key === 'fundacao').direction, 'high');
  assert.equal(data.attributes.some((a) => a.key === 'pop'), false);
  const trunfoCard = data.cards.find((c) => c.isTrunfo);
  assert.equal(trunfoCard.values.pos, 141, 'official Unesp 50 anos stricto sensu total (2026)');
  assert.equal(trunfoCard.values.cursos, 136, 'official Unesp graduação courses total (Manual 2026)');
  for (let g = 1; g <= 9; g++) {
    assert.deepEqual(
      data.cards.filter((c) => c.group === g).map((c) => c.letter).sort(),
      ['A', 'B', 'C', 'D'],
    );
  }
  assert.equal(new Set(data.cards.filter((c) => !c.isTrunfo).map((c) => `${c.city}|${c.sigla}`)).size, 35, '34 units + Reitoria included');
  assert.ok(data.cards.some((c) => c.sigla === 'RUNESP'), 'Reitoria (RUNESP) is in the deck');
  for (const c of data.cards) {
    assert.equal(c.id, `${c.group}${c.letter}`);
    assert.ok(c.year >= 1900 && c.year <= 2026, `${c.id} year ${c.year}`);
    assert.ok(c.city, `${c.id} has city`);
    assert.equal(typeof c.image, 'string', `${c.id} image path`);
    assert.ok(fs.existsSync(new URL(`../../public/${c.image}`, import.meta.url)), `${c.id} image exists: ${c.image}`);
    assert.ok(c.photoCredit && c.photoUrl, `${c.id} photo credit present`);
    for (const a of data.attributes) {
      assert.equal(typeof c.values[a.key], 'number', `${c.id}.${a.key}`);
      assert.ok(c.values[a.key] >= 0, `${c.id}.${a.key} non-negative`);
    }
  }
});

test('formatValue formats pos and fundacao correctly and concorrencia with comma decimal', () => {
  const posAttr = ATTRS.find((a) => a.key === 'pos');
  const fundAttr = ATTRS.find((a) => a.key === 'fundacao');
  const concAttr = ATTRS.find((a) => a.key === 'concorrencia');
  assert.equal(formatValue(1958, fundAttr), '1958');
  assert.equal(formatValue(15, posAttr), '15 prog.');
  assert.equal(formatValue(13.4, concAttr), `13,4 ${concAttr.unit}`);
});

test('attribute directions work: fundacao newer (high) wins, custom low attr also works', () => {
  const A = card('1A', 'A', { cursos: 2, fundacao: 1950 });
  const B = card('1B', 'B', { cursos: 8, fundacao: 1923 });
  const s = setup([[A], [B]]);
  playRound(s, 'cursos', ATTRS);
  assert.equal(s.lastResult.winnerPlayerId, 'p2');

  const s2 = setup([[A], [B]]);
  playRound(s2, 'fundacao', ATTRS);
  assert.equal(s2.lastResult.winnerPlayerId, 'p1', 'newer foundation year (higher number) wins');

  const lowDefs = [{ key: 'cursos', label: 'Cursos', unit: '', direction: 'low', icon: '' }];
  const s3 = setup([[A], [B]]);
  playRound(s3, 'cursos', lowDefs);
  assert.equal(s3.lastResult.winnerPlayerId, 'p1', 'low direction picks smaller value');
});

test('TRUNFO beats B/C/D and is blocked by any A card', () => {
  const T = card('1D', 'D', { cursos: 137 }, { isTrunfo: true });
  const B = card('1B', 'B', { cursos: 999 });
  const A = card('2A', 'A', { cursos: 1 });
  const s1 = setup([[T], [B]]);
  playRound(s1, 'cursos', ATTRS);
  assert.equal(s1.lastResult.winnerPlayerId, 'p1');
  assert.equal(s1.lastResult.trunfoBlocked, false);

  const s2 = setup([[T], [B], [A]]);
  playRound(s2, 'cursos', ATTRS);
  assert.equal(s2.lastResult.trunfoBlocked, true);
  assert.equal(s2.lastResult.winnerPlayerId, 'p3', 'among A cards the best attribute wins');
});

test('tie, repeated tie without card duplication and reuse of last card', () => {
  const A = card('1A', 'A', { cursos: 4, fundacao: 1976, dist: 200 });
  const B = card('1B', 'B', { cursos: 4, fundacao: 1976, dist: 150 });
  const s = setup([[A], [B]]);
  playRound(s, 'cursos', ATTRS);
  assert.equal(s.lastResult.tie, true);
  assert.equal(s.pile.length, 2);
  continueAfterReveal(s);
  playRound(s, 'fundacao', ATTRS, getTieContenders(s));
  assert.equal(s.pile.length, 2, 'no duplication in dispute pile');
  assert.equal(s.lastResult.entries.every((e) => e.reused), true);
  continueAfterReveal(s);
  playRound(s, 'dist', ATTRS, getTieContenders(s)); // A 150 km vs B 200 km: higher dist wins
  assert.equal(s.lastResult.winnerPlayerId, 'p1');
  assert.equal(totalCards(s), 2);
});

test('human player starts when present', () => {
  const s = createGame(['Você', 'IA1', 'IA2'], data.cards, fixedRng(0.99), {
    aiFlags: [false, true, true],
  });
  assert.equal(s.players[s.currentPlayerIndex].isAI, false);
  assert.equal(s.currentPlayerIndex, 0);
});

test('game over transfers all cards to single remaining player', () => {
  const A = card('1A', 'A', { cursos: 10 });
  const B = card('1B', 'B', { cursos: 1 });
  const s = setup([[A], [B]]);
  playRound(s, 'cursos', ATTRS);
  assert.equal(s.phase, 'gameover');
  assert.equal(s.winnerId, 'p1');
  assert.equal(s.players[0].pile.length, 2);
  checkGameOver(s);
});
