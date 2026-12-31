// @ts-check
/** AI opponent for Unesp Duelo de Unidades: picks the attribute with best expected score against the deck. */

/**
 * Expected attribute score (win = 1, tie = 0.5) against a pool of cards.
 * @param {number} value
 * @param {import('./types.js').AttributeDef} attr
 * @param {boolean} invert
 * @param {import('./types.js').Card[]} pool
 */
function expectedScore(value, attr, invert, pool) {
  const dir = invert ? (attr.direction === 'high' ? 'low' : 'high') : attr.direction;
  let w = 0;
  let t = 0;
  for (const other of pool) {
    const v = Number(other.values[attr.key]);
    if (v === value) t++;
    else if ((dir === 'high' && value > v) || (dir === 'low' && value < v)) w++;
  }
  return (w + 0.5 * t) / Math.max(1, pool.length);
}

/**
 * Choose an attribute and whether to spend Nitro for the current AI player.
 * @param {import('./types.js').GameState} state
 * @param {import('./types.js').AttributeDef[]} attributeDefs
 * @param {import('./types.js').Card[]} allCards
 * @param {() => number} [rng]
 * @returns {{key:string, nitro:boolean}}
 */
export function chooseAIPlay(state, attributeDefs, allCards, rng = Math.random) {
  const player = state.players[state.currentPlayerIndex];
  const card = player.pile[0];
  if (!card) throw new Error('IA sem carta para jogar.');

  const normalScores = attributeDefs.map((attr) => ({
    key: attr.key,
    score: expectedScore(Number(card.values[attr.key]), attr, false, allCards),
  }));

  // Nitro logic: use on weak cards (never on TRUNFO) when inversion gives a strong boost.
  if (state.nitroMode && player.nitroAvailable && !card.isTrunfo) {
    const bestNormal = Math.max(...normalScores.map((s) => s.score));
    const invOptions = attributeDefs
      .map((attr) => ({ key: attr.key, score: expectedScore(Number(card.values[attr.key]), attr, true, allCards) }))
      .sort((a, b) => b.score - a.score);
    const bestInv = invOptions[0];
    if (bestNormal < 0.30 && bestInv.score >= 0.55 && bestInv.score - bestNormal >= 0.30 && rng() < 0.85) {
      return { key: bestInv.key, nitro: true };
    }
  }

  // Small noise so the AI is strong but not 100% deterministic/predictable.
  const best = normalScores
    .map((s) => ({ key: s.key, noisy: s.score + (rng() - 0.5) * 0.14 }))
    .sort((a, b) => b.noisy - a.noisy)[0];

  return { key: best.key, nitro: false };
}
