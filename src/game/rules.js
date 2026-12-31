// @ts-check
/** @typedef {import('./types.js').Card} Card */
/** @typedef {import('./types.js').Player} Player */
/** @typedef {import('./types.js').GameState} GameState */
/** @typedef {import('./types.js').AttributeDef} AttributeDef */

export function shuffle(array, rng = Math.random) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createGame(playerNames, cards, rng = Math.random, options = {}) {
  const names = playerNames.map((n) => n.trim()).filter(Boolean);
  if (names.length < 2 || names.length > 4) throw new Error('Informe de 2 a 4 jogadores.');
  const deck = shuffle(cards, rng);
  /** @type {Player[]} */
  const players = names.map((name, i) => ({
    id: `p${i + 1}`,
    name,
    pile: [],
    nitroAvailable: !!options.nitro,
    isAI: options.aiFlags ? !!options.aiFlags[i] : false,
  }));
  deck.forEach((card, i) => {
    players[i % players.length].pile.push(card);
  });
  // Human starts when at least one human is at the table; otherwise random.
  const firstHuman = players.findIndex((p) => !p.isAI);
  const startIndex = firstHuman !== -1 ? firstHuman : Math.floor(rng() * players.length);
  return /** @type {GameState} */ ({
    phase: 'privacy',
    players,
    currentPlayerIndex: startIndex,
    round: 1,
    pile: [],
    lastResult: null,
    winnerId: null,
    log: [`Partida iniciada com ${players.length} jogadores. Começa ${players[startIndex].name}.`],
    _tiePlayerIds: null,
    _lastPlayed: {},
    nitroMode: !!options.nitro,
  });
}

export function activePlayers(state) {
  return state.players.filter((p) => p.pile.length > 0);
}

export function getCurrentPlayer(state) {
  return state.players[state.currentPlayerIndex];
}

export function ensureCurrentCanPlay(state) {
  let guard = 0;
  while (state.players[state.currentPlayerIndex].pile.length === 0 && guard < state.players.length) {
    state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
    guard++;
  }
}

export function startChoosing(state) {
  ensureCurrentCanPlay(state);
  const cur = getCurrentPlayer(state);
  if (!cur || cur.pile.length === 0) return checkGameOver(state);
  state.phase = 'choose';
  return state;
}

/**
 * Resolve a round. Only players in `contenders` (ids) compete; by default all players with cards.
 * @param {GameState} state
 * @param {string} attributeKey
 * @param {AttributeDef[]} attributeDefs
 * @param {string[] | null} contenderIds
 * @param {boolean} invert
 */
export function playRound(state, attributeKey, attributeDefs, contenderIds = null, invert = false) {
  if (state.phase !== 'choose') throw new Error('Não é hora de escolher atributo.');
  const baseAttr = attributeDefs.find((a) => a.key === attributeKey);
  if (!baseAttr) throw new Error('Atributo inválido.');
  const dir = invert ? (baseAttr.direction === 'high' ? 'low' : 'high') : baseAttr.direction;
  const attr = { ...baseAttr, direction: dir, inverted: invert };

  const initiator = getCurrentPlayer(state);
  if (invert) {
    if (!state.nitroMode || !initiator.nitroAvailable) throw new Error('Reviravolta indisponível.');
    initiator.nitroAvailable = false;
  }

  const contenders = contenderIds
    ? state.players.filter((p) => contenderIds.includes(p.id))
    : state.players.filter((p) => p.pile.length > 0);

  // In a tie-break, a tied player may have exhausted their pile: reuse their last played card.
  const entries = contenders.map((p) => {
    const hadCard = p.pile.length > 0;
    const card = hadCard ? p.pile.shift() : state._lastPlayed[p.id];
    if (!card) throw new Error(`Sem carta disponível para ${p.name} no desempate.`);
    state._lastPlayed[p.id] = card;
    return {
      playerId: p.id,
      playerName: p.name,
      card,
      value: card.values[attributeKey],
      winner: false,
      eliminated: false,
      reason: '',
      reused: !hadCard,
    };
  });

  const trunfoEntry = entries.find((e) => e.card.isTrunfo);
  let winnerEntry = null;
  let trunfoBlocked = false;

  if (trunfoEntry) {
    const trunfoIsA = trunfoEntry.card.letter === 'A';
    const otherAs = entries.filter((e) => e.card.letter === 'A' && e.playerId !== trunfoEntry.playerId);
    if (!trunfoIsA && otherAs.length > 0) {
      trunfoBlocked = true;
      trunfoEntry.reason = 'Bloqueado por carta A';
      trunfoEntry.eliminated = true;
      winnerEntry = pickByAttribute(otherAs, attr);
      entries.forEach((e) => { if (e.card.letter !== 'A') e.eliminated = true; });
    } else {
      winnerEntry = trunfoEntry;
      trunfoEntry.reason = 'Super Trunfo!';
      entries.forEach((e) => { if (e.playerId !== trunfoEntry.playerId) e.eliminated = true; });
    }
  } else {
    winnerEntry = pickByAttribute(entries, attr);
  }

  let bestEntries = [];
  if (winnerEntry) {
    const eligible = trunfoBlocked
      ? entries.filter((e) => e.card.letter === 'A')
      : entries.filter((e) => !e.eliminated);
    bestEntries = eligible.filter((e) => Number(e.value) === Number(winnerEntry.value));
  }

  // Cards reused from a previous tie are already in the dispute pile.
  const freshCards = entries.filter((e) => !e.reused).map((e) => e.card);
  const isTie = bestEntries.length > 1;

  if (isTie) {
    state.pile.push(...freshCards);
    bestEntries.forEach((e) => { e.reason = 'Empate'; });
    state.lastResult = {
      attributeKey,
      inverted: invert,
      entries,
      winnerPlayerId: null,
      tie: true,
      tiePlayerIds: bestEntries.map((e) => e.playerId),
      trunfoPlayed: !!trunfoEntry,
      trunfoBlocked,
    };
    state.log.unshift(`Rodada ${state.round}: empate em ${attr.label}${invert ? ' (Reviravolta)' : ''} (${bestEntries.map((e) => e.playerName).join(' x ')}). Monte acumula ${state.pile.length} cartas.`);
    state.phase = 'reveal';
    state._tiePlayerIds = bestEntries.map((e) => e.playerId);
    // Tie-break starts with the tied player first in table order from the current chooser.
    const tieIdSet = new Set(bestEntries.map((e) => e.playerId));
    const nPlayers = state.players.length;
    for (let step = 0; step < nPlayers; step++) {
      const idx = (state.currentPlayerIndex + step) % nPlayers;
      if (tieIdSet.has(state.players[idx].id)) {
        state.currentPlayerIndex = idx;
        break;
      }
    }
    return state;
  }

  const winnerPlayer = state.players.find((p) => p.id === winnerEntry.playerId);
  winnerEntry.winner = true;
  winnerEntry.reason = winnerEntry.reason || 'Melhor valor';
  const winnings = [...freshCards, ...state.pile];
  state.pile = [];
  if (winnerPlayer) winnerPlayer.pile.push(...winnings);
  state.currentPlayerIndex = state.players.findIndex((p) => p.id === winnerEntry.playerId);
  state.lastResult = {
    attributeKey,
    inverted: invert,
    entries,
    winnerPlayerId: winnerEntry.playerId,
    tie: false,
    tiePlayerIds: [],
    trunfoPlayed: !!trunfoEntry,
    trunfoBlocked,
  };
  state._tiePlayerIds = null;
  state.log.unshift(`Rodada ${state.round}: ${winnerEntry.playerName} venceu em ${attr.label}${invert ? ' (Reviravolta)' : ''} com ${winnerEntry.card.name} (${formatValue(winnerEntry.value, attr)}). Levou ${winnings.length} carta(s).`);
  state.round += 1;
  state.phase = 'reveal';
  return checkGameOver(state);
}

function pickByAttribute(entries, attr) {
  let best = entries[0];
  for (const e of entries) {
    if (attr.direction === 'high') {
      if (Number(e.value) > Number(best.value)) best = e;
    } else {
      if (Number(e.value) < Number(best.value)) best = e;
    }
  }
  return best;
}

export function formatValue(value, attr) {
  if (attr.key === 'pop') {
    return `${Number(value).toLocaleString('pt-BR')} ${attr.unit}`.trim();
  }
  if (attr.key === 'concorrencia') {
    const num = Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return `${num} ${attr.unit}`.trim();
  }
  return `${value}${attr.unit ? ' ' + attr.unit : ''}`;
}

export function checkGameOver(state) {
  const withCards = state.players.filter((p) => p.pile.length > 0);
  const totalCards = state.players.reduce((s, p) => s + p.pile.length, 0) + state.pile.length;
  if (withCards.length === 1 && totalCards > 0) {
    // Give any leftover dispute pile to the last player with cards.
    if (state.pile.length > 0) {
      withCards[0].pile.push(...state.pile);
      state.pile = [];
    }
    state.phase = 'gameover';
    state.winnerId = withCards[0].id;
    state.log.unshift(`Fim de jogo: ${withCards[0].name} venceu com todas as cartas!`);
  }
  if (withCards.length === 0) {
    state.phase = 'gameover';
    state.winnerId = null;
  }
  return state;
}

export function continueAfterReveal(state) {
  if (state.phase === 'gameover') return state;
  ensureCurrentCanPlay(state);
  if (state._tiePlayerIds && state._tiePlayerIds.length > 1) {
    state.phase = 'choose';
  } else {
    state.phase = 'privacy';
  }
  return state;
}

export function getTieContenders(state) {
  return state._tiePlayerIds && state._tiePlayerIds.length > 1 ? state._tiePlayerIds : null;
}
