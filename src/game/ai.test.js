import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createGame, startChoosing, playRound, continueAfterReveal, getTieContenders,
} from './rules.js';
import { chooseAIPlay } from './ai.js';

const data = JSON.parse(fs.readFileSync(new URL('../data/cards.json', import.meta.url), 'utf8'));

test('chooseAIPlay always returns valid attribute and respects Reviravolta availability', () => {
  let seed = 42;
  const rng = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const s = createGame(['Você', 'IA1', 'IA2'], data.cards, rng, { nitro: false, aiFlags: [false, true, true] });
  s.currentPlayerIndex = 1;
  startChoosing(s);
  for (let i = 0; i < 200; i++) {
    const choice = chooseAIPlay(s, data.attributes, data.cards, rng);
    assert.ok(data.attributes.some((a) => a.key === choice.key));
    assert.equal(choice.nitro, false);
  }
});

test('20 full AI-only games complete cleanly with all deck cards conserved', () => {
  const DECK_N = data.cards.length;
  let seed = 99;
  const rng = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  for (let g = 0; g < 20; g++) {
    const s = createGame(['IA1', 'IA2', 'IA3', 'IA4'], data.cards, rng, {
      nitro: g % 2 === 1,
      aiFlags: [true, true, true, true],
    });
    let steps = 0;
    while (s.phase !== 'gameover' && steps < 3000) {
      startChoosing(s);
      const choice = chooseAIPlay(s, data.attributes, data.cards, rng);
      playRound(s, choice.key, data.attributes, getTieContenders(s), choice.nitro);
      if (s.phase === 'reveal') continueAfterReveal(s);
      const total = s.players.reduce((sum, p) => sum + p.pile.length, 0) + s.pile.length;
      assert.equal(total, DECK_N);
      steps++;
    }
    assert.equal(s.phase, 'gameover', `game ${g} completed`);
  }
});
