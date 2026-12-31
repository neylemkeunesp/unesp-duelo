import './style.css';
import data from './data/cards.json';
import {
  createGame, startChoosing, playRound, continueAfterReveal,
  getCurrentPlayer, formatValue, getTieContenders,
} from './game/rules.js';
import { chooseAIPlay } from './game/ai.js';

const app = document.getElementById('app');
const STORAGE_KEY = 'unesp-duelo-state-v4';
const THEME_KEY = 'unesp-duelo-theme';
let theme = 'dark';
try { theme = localStorage.getItem(THEME_KEY) || 'dark'; } catch (e) { theme = 'dark'; }

function applyTheme() {
  document.documentElement.setAttribute('data-theme', theme);
}

function themeLabel() {
  return theme === 'dark' ? '☀️ Modo claro' : '🌙 Modo escuro';
}

function themeButtonHtml() {
  return `<button type="button" class="btn small theme-btn" data-theme-toggle aria-label="Alternar tema claro ou escuro">${themeLabel()}</button>`;
}

applyTheme();

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-theme-toggle]');
  if (!btn) return;
  theme = theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, theme); } catch (err) { /* ignore */ }
  applyTheme();
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => { b.textContent = themeLabel(); });
});

/** @type {any} */
let state = null;
let playerNameInputs = ['Você', 'Beto', 'Cida', 'Duda'];
let playerCount = 4;
let aiFlags = [false, true, true, true];
let nitroMode = false;
let selectedAttr = null;
let pendingNitro = false;
let showHelp = false;
let aiThinking = false;
let aiTimer = null;

function esc(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function attrByKey(key) {
  return data.attributes.find((a) => a.key === key);
}

const ATTR_ICONS = {
  cursos: '<path d="M12 6.5C10 4.8 6.5 4.5 3 5v13.5c3.5-.5 7-.2 9 1.5 2-1.7 5.5-2 9-1.5V5c-3.5-.5-7-.2-9 1.5Z"/><path d="M12 6.5V20"/>',
  fundacao: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10.5h18"/><path d="M7.5 14.5h2M14.5 14.5h2"/>',
  concorrencia: '<path d="M12 3c.9 3.4 5 5.4 5 10a5 5 0 0 1-10 0c0-2.4 1.4-4.3 2.7-5.6.2 1.5.9 2.4 1.8 2.8-.3-2.4.1-4.9.5-7.2Z"/><path d="M10.5 17.2a1.6 1.6 0 0 0 3 0c0-1.2-1.5-2.2-1.5-3-.2.8-1.5 1.7-1.5 3Z"/>',
  pos: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4.2"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(120 12 12)"/>',
  dist: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
};

function attrIcon(key) {
  const body = ATTR_ICONS[key] || '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8M12 8v8"/>';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="20" height="20" aria-hidden="true">${body}</svg>`;
}

function formatBtnValue(value, attr) {
  const full = formatValue(value, attr);
  if (attr.unit) {
    const idx = full.lastIndexOf(attr.unit);
    if (idx > 0) return `${esc(full.slice(0, idx))}<span class="unit">${esc(full.slice(idx))}</span>`;
  }
  return esc(full);
}

function attrStrength(val, a) {
  const v = Number(val);
  const n = data.cards.length;
  let wins = 0;
  let ties = 0;
  data.cards.forEach((c) => {
    const ov = Number(c.values[a.key]);
    if (a.direction === 'high' ? v > ov : v < ov) wins++;
    else if (v === ov) ties++;
  });
  const score = (wins + 0.5 * Math.max(0, ties - 1)) / Math.max(1, n - 1);
  return Math.round(Math.max(4, Math.min(100, score * 100)));
}

function heroArtSvg() {
  return `
    <svg class="hero-art" viewBox="0 0 720 168" role="img" aria-label="Ilustração do campus universitário e medalhão de 50 anos da Unesp">
      <defs>
        <linearGradient id="hg-sky" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="var(--accent)" stop-opacity="0"/>
          <stop offset="0.5" stop-color="var(--accent)" stop-opacity="0.22"/>
          <stop offset="1" stop-color="var(--accent)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <ellipse cx="360" cy="84" rx="320" ry="68" fill="url(#hg-sky)"/>
      <circle cx="360" cy="74" r="60" class="ha-sun"/>
      <circle cx="360" cy="74" r="51" class="ha-medallion-ring"/>
      <text x="360" y="87" text-anchor="middle" class="ha-50">50</text>
      <text x="360" y="103" text-anchor="middle" class="ha-anos">ANOS</text>
      <!-- left colonnade building -->
      <g class="ha-bld">
        <path d="M56 128h158l-8-10H64z" class="ha-fill"/>
        <rect x="70" y="64" width="130" height="54" class="ha-fill"/>
        <path d="M62 64l73-24 73 24z" class="ha-fill-strong"/>
        <rect x="64" y="114" width="142" height="5" class="ha-fill-strong"/>
        <g class="ha-col">
          <rect x="82" y="70" width="8" height="42"/><rect x="104" y="70" width="8" height="42"/>
          <rect x="126" y="70" width="8" height="42"/><rect x="158" y="70" width="8" height="42"/>
          <rect x="180" y="70" width="8" height="42"/>
        </g>
        <circle cx="135" cy="54" r="7" class="ha-clock"/>
      </g>
      <!-- clock tower left-center -->
      <g class="ha-bld">
        <rect x="232" y="44" width="34" height="76" class="ha-fill"/>
        <path d="M228 44l21-20 21 20z" class="ha-fill-strong"/>
        <circle cx="249" cy="62" r="8" class="ha-clock"/>
        <rect x="242" y="82" width="14" height="38" class="ha-window"/>
      </g>
      <!-- right modern campus blocks -->
      <g class="ha-bld">
        <rect x="452" y="62" width="96" height="58" class="ha-fill"/>
        <rect x="462" y="72" width="18" height="10" class="ha-window"/><rect x="488" y="72" width="18" height="10" class="ha-window"/><rect x="514" y="72" width="18" height="10" class="ha-window"/>
        <rect x="462" y="90" width="18" height="10" class="ha-window"/><rect x="488" y="90" width="18" height="10" class="ha-window"/><rect x="514" y="90" width="18" height="10" class="ha-window"/>
        <rect x="560" y="48" width="86" height="72" class="ha-fill"/>
        <path d="M554 48h98v-8H554z" class="ha-fill-strong"/>
        <rect x="570" y="58" width="14" height="48" class="ha-window"/><rect x="592" y="58" width="14" height="48" class="ha-window"/><rect x="614" y="58" width="14" height="48" class="ha-window"/>
      </g>
      <!-- trees and ground -->
      <g class="ha-tree">
        <circle cx="32" cy="108" r="14"/><circle cx="224" cy="108" r="10"/>
        <circle cx="438" cy="106" r="12"/><circle cx="668" cy="104" r="16"/>
      </g>
      <rect x="24" y="120" width="672" height="4" rx="2" class="ha-ground"/>
      <rect x="140" y="128" width="440" height="3" rx="1.5" class="ha-ground-accent"/>
    </svg>
  `;
}

function saveState() {
  if (!state) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (e) { /* storage disabled */ }
}

function clearSavedState() {
  try { localStorage.removeItem(STORAGE_KEY); }
  catch (e) { /* storage disabled */ }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.players) || !s.players.length) return null;
    if (!['privacy', 'choose', 'reveal', 'gameover'].includes(s.phase)) return null;
    return s;
  } catch (e) { return null; }
}

function clearAITimer() {
  if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
  aiThinking = false;
}

function scheduleAIRound() {
  clearAITimer();
  aiThinking = true;
  render();
  aiTimer = setTimeout(() => {
    aiThinking = false;
    aiTimer = null;
    if (!state || state.phase !== 'choose' || showHelp) { render(); return; }
    const cur = getCurrentPlayer(state);
    if (!cur || !cur.isAI) { proceedTurn(); return; }
    try {
      const choice = chooseAIPlay(state, data.attributes, data.cards, Math.random);
      playRound(state, choice.key, data.attributes, getTieContenders(state), choice.nitro);
    } catch (err) { alert(err.message); }
    selectedAttr = null;
    pendingNitro = false;
    render();
  }, 1050);
}

function proceedTurn() {
  if (!state || state.phase === 'gameover') return render();
  const cur = getCurrentPlayer(state);
  if (!cur) return render();
  if (cur.isAI) {
    startChoosing(state);
    scheduleAIRound();
  } else {
    const humanCount = state.players.filter((p) => !p.isAI).length;
    if (humanCount > 1) {
      state.phase = 'privacy';
      render();
    } else {
      startChoosing(state);
      selectedAttr = null;
      pendingNitro = false;
      render();
    }
  }
}

function resumeGame() {
  if (!state) return render();
  const cur = state.phase !== 'gameover' ? getCurrentPlayer(state) : null;
  if (cur && cur.isAI && (state.phase === 'choose' || state.phase === 'privacy')) {
    if (state.phase === 'privacy') startChoosing(state);
    scheduleAIRound();
  } else {
    render();
  }
}

function render() {
  saveState();
  if (showHelp) return renderHelpOverlay();
  if (!state) return renderSetup();
  if (aiThinking && state.phase === 'choose') return renderAIThinking();
  if (state.phase === 'privacy') return renderPrivacy();
  if (state.phase === 'choose') return renderChoose();
  if (state.phase === 'reveal') return renderReveal();
  if (state.phase === 'gameover') return renderGameOver();
}

function rulesList() {
  return `
    <ul>
      <li>Cada jogador vê só a <strong>carta do topo</strong> do seu monte.</li>
      <li>Na sua vez, escolha um atributo. Vence quem tiver o melhor valor (▲ maior / ▼ menor).</li>
      <li>Quem vence leva as cartas da rodada para o fundo do monte e escolhe o próximo atributo.</li>
      <li><strong>TRUNFO (UNESP 50 Anos)</strong>: vence automaticamente cartas <strong>B, C e D</strong>. Perde apenas para cartas com letra <strong>A</strong>.</li>
      <li>Empate: cartas vão para o monte de disputa e só os empatados desempatam com outro atributo. Se um empatado ficar sem cartas, reutiliza a última que jogou.</li>
      <li><strong>Modo Reviravolta</strong> (opcional): 1x por jogador na partida, inverte ▲/▼ do atributo escolhido só naquela rodada.</li>
      <li><strong>IA</strong>: o Jogador 1 é você; os demais assentos começam como IA 🤖 e podem ser trocados para Humano na montagem da mesa. As IAs jogam sozinhas e você acompanha a revelação de cada rodada.</li>
      <li><strong>Fundação</strong>: ano de fundação mais novo (▲ maior) vence, valorizando unidades menores e recentes.</li>
      <li><strong>Reitoria (RUNESP)</strong>: está no baralho como unidade administrativa — não tem graduação própria, mas soma programas de pós-graduação diretos e das unidades complementares ligadas a ela.</li>
      <li>Vence quem ficar com todas as ${data.cards.length} cartas.</li>
    </ul>
  `;
}

function photoCreditsBlock() {
  return `
    <details class="rules-box credits-box">
      <summary>Créditos dos logotipos</summary>
      <p class="photo-credits-intro">Logotipos das unidades do Wikimedia Commons (ou logotipo institucional da Unesp na Reitoria e nas unidades sem brasão próprio publicado, indicado abaixo) e marca oficial Unesp 50 anos na carta TRUNFO.</p>
      <ul class="photo-credits-list">
        ${data.cards.map((c) => `<li><strong>${esc(c.id)}</strong> <a href="${esc(c.photoUrl)}" target="_blank" rel="noopener noreferrer">${esc(c.name)}</a> — ${esc(c.photoCredit)}</li>`).join('')}
      </ul>
    </details>
  `;
}

function renderHelpOverlay() {
  app.innerHTML = `
    <div class="shell">
      <section class="panel gameover-panel">
        <p class="eyebrow">Unesp 50 Anos</p>
        <h2 class="winner-title">Como jogar</h2>
        <div class="rules-inline">${rulesList()}</div>
        ${photoCreditsBlock()}
        <div class="setup-actions"><button class="btn primary" id="closeHelp">Fechar</button>${themeButtonHtml()}</div>
      </section>
    </div>
  `;
  document.getElementById('closeHelp').addEventListener('click', () => { showHelp = false; resumeGame(); });
}

function renderSetup() {
  const saved = loadState();
  app.innerHTML = `
    <div class="shell">
      <div class="setup-theme-row">${themeButtonHtml()}</div>
      <header class="hero">
        <p class="eyebrow">Jogo de cartas • Edição 50 anos da Unesp (1976–2026)</p>
        <h1><span class="hero-top">UNESP 50 ANOS</span><span class="hero-sub">Duelo de Unidades</span></h1>
        <div class="hero-art-wrap">${heroArtSvg()}</div>
        <p class="lede">Compare faculdades e institutos da Unesp, escolha o atributo certo e fique com todas as cartas. Edição especial de 50 anos (1976–2026), inspirada no clima do Super Trunfo.</p>
      </header>

      ${saved ? `
        <div class="continue-bar">
          <span>Partida salva: ${esc(saved.players.map((p) => p.name).join(' × '))} • rodada ${saved.round}</span>
          <button class="btn primary small" id="continueBtn">Continuar partida</button>
        </div>
      ` : ''}

      <section class="panel setup-panel">
        <div class="panel-head">
          <h2>Montar mesa</h2>
          <p>Jogador 1 (você) contra as IAs 🤖 — ou toque em IA/Humano para alternar os demais assentos.</p>
        </div>

        <div class="player-count">
          <span class="label">Número de jogadores</span>
          <div class="segmented">
            ${[2, 3, 4].map((n) => `<button class="seg ${playerCount === n ? 'active' : ''}" data-count="${n}">${n}</button>`).join('')}
          </div>
        </div>

        <div class="names-grid">
          ${Array.from({ length: playerCount }).map((_, i) => `
            <div class="field seat-card ${i === 0 ? 'is-you' : ''}">
              <div class="field-head">
                <span>${i === 0 ? 'Jogador 1 (você)' : `Jogador ${i + 1}`}</span>
                ${i === 0
                  ? '<span class="role-badge human">👤 Humano</span>'
                  : `<button type="button" class="role-badge ${aiFlags[i] ? 'ai' : 'human'}" data-aitoggle="${i}">${aiFlags[i] ? '🤖 IA' : '👤 Humano'}</button>`}
              </div>
              <input type="text" maxlength="18" data-name="${i}" value="${esc(playerNameInputs[i] || '')}" placeholder="Nome do jogador ${i + 1}" />
            </div>
          `).join('')}
        </div>

        <label class="toggle-row">
          <input type="checkbox" id="nitroToggle" ${nitroMode ? 'checked' : ''} />
          <span><strong>Modo Reviravolta</strong> — cada jogador pode inverter ▲/▼ uma vez por partida</span>
        </label>

        <div class="setup-actions">
          <button id="startBtn" class="btn primary">Embaralhar e jogar</button>
          <button id="helpBtn" class="btn ghost">Como jogar</button>
        </div>

        <details class="rules-box">
          <summary>Regras completas</summary>
          ${rulesList()}
        </details>
        ${photoCreditsBlock()}
      </section>
      <footer class="footer-note">34 unidades + Reitoria (RUNESP) + carta TRUNFO 50 anos • 36 cartas • logotipos oficiais • projeto independente de fãs, sem vínculo oficial com a Unesp</footer>
    </div>
  `;

  app.querySelectorAll('[data-count]').forEach((btn) => {
    btn.addEventListener('click', () => { playerCount = Number(btn.getAttribute('data-count')); render(); });
  });
  app.querySelectorAll('[data-aitoggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-aitoggle'));
      aiFlags[idx] = !aiFlags[idx];
      render();
    });
  });
  app.querySelectorAll('[data-name]').forEach((inp) => {
    inp.addEventListener('input', (e) => { playerNameInputs[Number(inp.getAttribute('data-name'))] = e.target.value; });
  });
  document.getElementById('nitroToggle').addEventListener('change', (e) => { nitroMode = e.target.checked; });
  document.getElementById('helpBtn').addEventListener('click', () => { showHelp = true; render(); });
  const cont = document.getElementById('continueBtn');
  if (cont) cont.addEventListener('click', () => {
    state = saved;
    selectedAttr = null;
    pendingNitro = false;
    resumeGame();
  });
  document.getElementById('startBtn').addEventListener('click', () => {
    const names = playerNameInputs.slice(0, playerCount).map((n, i) => n.trim() || (i === 0 ? 'Você' : `IA ${i}`));
    const flags = aiFlags.slice(0, playerCount);
    flags[0] = false;
    try {
      state = createGame(names, data.cards, Math.random, { nitro: nitroMode, aiFlags: flags });
      selectedAttr = null;
      pendingNitro = false;
      proceedTurn();
    } catch (err) { alert(err.message); }
  });
}

function topbar() {
  return `
    <div class="topbar">
      <div class="topbar-left">
        <button class="btn ghost small" id="backHome">← Início</button>
        <button class="btn ghost small" id="helpBtn">? Regras</button>
      </div>
      <div class="topbar-right">${themeButtonHtml()}<div class="round-badge">Rodada ${state.round}</div></div>
    </div>
  `;
}

function bindTopbar() {
  document.getElementById('backHome').addEventListener('click', () => {
    if (confirm('Voltar ao início? A partida atual fica salva para continuar depois.')) {
      clearAITimer();
      saveState();
      state = null;
      render();
    }
  });
  document.getElementById('helpBtn').addEventListener('click', () => { clearAITimer(); showHelp = true; render(); });
}

function renderScoreboard() {
  const total = data.cards.length;
  const cur = state.phase !== 'gameover' ? getCurrentPlayer(state) : null;
  const humanCount = state.players.filter((p) => !p.isAI).length;
  let statusText = '';
  if (state.phase === 'gameover') {
    statusText = '🏆 Partida encerrada';
  } else if (state.phase === 'choose' && aiThinking) {
    statusText = `🤖 ${cur ? esc(cur.name) : 'IA'} está pensando na jogada...`;
  } else if (state.phase === 'choose') {
    statusText = cur && cur.isAI
      ? `🤖 Vez de ${esc(cur.name)} — a IA vai escolher...`
      : (humanCount > 1 ? `Vez de ${esc(cur.name)} — escolha um atributo` : 'Sua vez — escolha um atributo');
  } else if (state.phase === 'privacy') {
    statusText = cur ? `🔒 Passe o aparelho para ${esc(cur.name)}` : 'Preparar próxima rodada';
  } else if (state.phase === 'reveal') {
    const r = state.lastResult;
    const winEntry = r ? r.entries.find((e) => e.winner) : null;
    statusText = winEntry
      ? `Resultado: ${esc(winEntry.playerName)} venceu a rodada`
      : `Empate na rodada ${state.round} • Monte acumula ${state.pile.length} carta(s)`;
  }
  return `
    <div class="scoreboard">
      ${state.players.map((p, idx) => {
        const isTurn = idx === state.currentPlayerIndex && state.phase === 'choose';
        const isRoundWinner = state.phase === 'reveal' && state.lastResult && state.lastResult.winnerPlayerId === p.id;
        const active = isTurn || isRoundWinner;
        const out = p.pile.length === 0;
        const pct = (p.pile.length / total) * 100;
        return `
          <div class="score ${active ? 'active' : ''} ${out ? 'out' : ''}">
            <div class="score-top">
              <span class="score-name">${p.isAI ? '🤖 ' : ''}${esc(p.name)}</span>
              <span class="score-count">${p.pile.length}</span>
            </div>
            ${isTurn ? '<div class="turn-pill"><span class="pulse-dot"></span>NA VEZ</div>' : ''}
            ${isRoundWinner ? '<div class="turn-pill win-pill">VENCEU</div>' : ''}
            <div class="score-bar"><div class="score-fill" style="width:${pct}%"></div></div>
            ${state.nitroMode ? `<div class="nitro-tag ${p.nitroAvailable ? '' : 'used'}">${p.nitroAvailable ? '⚡ Reviravolta' : 'Reviravolta usada'}</div>` : ''}
          </div>
        `;
      }).join('')}
    </div>
    <div class="scoreboard-foot">
      <div class="turn-status">${statusText}</div>
      ${state.pile.length > 0 ? `<div class="pile-badge">Monte de disputa: ${state.pile.length} carta(s)</div>` : ''}
    </div>
  `;
}

function renderPrivacy() {
  const current = getCurrentPlayer(state);
  const tieIds = getTieContenders(state);
  const tieNote = tieIds ? `<p class="tie-note">Desempate entre: <strong>${tieIds.map((id) => esc(state.players.find((p) => p.id === id)?.name || '')).join(' × ')}</strong></p>` : '';
  app.innerHTML = `
    <div class="shell game-shell">
      ${topbar()}
      ${renderScoreboard()}
      <section class="panel privacy-panel">
        <div class="card-back" aria-hidden="true">
          <div class="card-back-inner">
            <span class="cb-star">★</span>
            <span class="cb-title">UNESP</span>
            <span class="cb-50">50</span>
            <span class="cb-sub">ANOS • 1976–2026</span>
          </div>
        </div>
        <p class="eyebrow">Entregue o aparelho para</p>
        <h2 class="big-name">${esc(current.name)}</h2>
        ${tieNote}
        <p class="lede">Carta virada para proteger sua jogada. Só ${esc(current.name)} deve tocar em “Ver minha carta”.</p>
        <button class="btn primary big" id="revealMyCard">Ver minha carta</button>
      </section>
    </div>
  `;
  bindTopbar();
  document.getElementById('revealMyCard').addEventListener('click', () => {
    startChoosing(state);
    selectedAttr = null;
    pendingNitro = false;
    render();
  });
}

function renderCard(card, opts = {}) {
  const { highlightKey = null, showValues = true, compact = false, winner = false, dim = false, inverted = false } = opts;
  return `
    <div class="car-card ${compact ? 'compact' : ''} ${winner ? 'winner' : ''} ${dim ? 'dim' : ''} ${card.isTrunfo ? 'trunfo' : ''}">
      <div class="car-card-top">
        <span class="car-id">${esc(card.id)}</span>
        ${card.isTrunfo ? '<span class="trunfo-badge">TRUNFO</span>' : `<span class="car-year">${esc(card.city || '')}</span>`}
      </div>
      <div class="car-visual">
        <div class="car-photo">
          ${card.image ? `<img src="${esc(import.meta.env.BASE_URL + card.image)}" alt="${esc(card.name)}" loading="lazy" onerror="this.parentElement.classList.add('failed')" />` : ''}
          <div class="car-emoji-fallback">${card.emoji}</div>
        </div>
        <div class="car-nameplate">
          <div class="car-name">${esc(card.name)}</div>
          <div class="car-version">${card.isTrunfo ? esc(card.version) + ' • Edição especial' : esc(card.sigla || card.version) + ' • Criada em ' + card.year}</div>
          ${card.isTrunfo ? '<div class="trunfo-seal">★ Edição 50 anos</div>' : ''}
        </div>
      </div>
      <div class="attrs">
        ${data.attributes.map((a) => {
          const val = card.values[a.key];
          const hl = highlightKey === a.key;
          const dir = hl && inverted ? (a.direction === 'high' ? 'low' : 'high') : a.direction;
          return `
            <div class="attr-row ${hl ? 'hl' : ''} ${hl && inverted ? 'inverted' : ''}">
              <span class="attr-icon">${attrIcon(a.key)}</span>
              <span class="attr-label">${esc(a.label)}</span>
              <span class="attr-dir ${dir}">${dir === 'high' ? '▲' : '▼'}</span>
              <span class="attr-val">${showValues ? esc(formatValue(val, a)) : '—'}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderAIThinking() {
  const cur = getCurrentPlayer(state);
  app.innerHTML = `
    <div class="shell game-shell">
      ${topbar()}
      ${renderScoreboard()}
      <section class="panel privacy-panel ai-thinking-panel">
        <div class="ai-robot">🤖</div>
        <h2 class="big-name">${esc(cur.name)}</h2>
        <p class="lede">A IA está pensando na jogada e escolhendo o atributo...</p>
        <div class="loading-dots"><span></span><span></span><span></span></div>
      </section>
    </div>
  `;
  bindTopbar();
}

function renderChoose() {
  const current = getCurrentPlayer(state);
  const card = current.pile[0];
  const tieIds = getTieContenders(state);
  const tieNote = tieIds ? `<div class="banner warn">Desempate! Só ${tieIds.map((id) => esc(state.players.find((p) => p.id === id)?.name || '')).join(' × ')} disputam esta rodada. Escolha outro atributo.</div>` : '';
  const canNitro = state.nitroMode && current.nitroAvailable;
  const chosenAttr = selectedAttr ? attrByKey(selectedAttr) : null;
  const effectiveDir = chosenAttr ? (pendingNitro ? (chosenAttr.direction === 'high' ? 'low' : 'high') : chosenAttr.direction) : null;

  app.innerHTML = `
    <div class="shell game-shell">
      ${topbar()}
      ${renderScoreboard()}
      ${tieNote}
      <section class="choose-layout">
        <div class="choose-card-col">
          <p class="eyebrow">Carta de ${esc(current.name)}</p>
          ${renderCard(card, { highlightKey: selectedAttr, showValues: true, inverted: pendingNitro })}
          <p class="card-count-note">Você tem ${current.pile.length} carta(s) no monte.</p>
          ${(card.source || card.photoCredit) ? `
            <details class="card-source-details">
              <summary>Fontes e créditos da carta</summary>
              ${card.source ? `<p class="source-note">Dados: ${esc(card.source)}</p>` : ''}
              ${card.photoCredit ? `<p class="source-note">Logo: ${esc(card.photoCredit)}</p>` : ''}
            </details>
          ` : ''}
        </div>
        <div class="choose-action-col">
          <div class="panel">
            <div class="panel-head">
              <h2>Escolha o atributo</h2>
              <p>▲ maior vence • ▼ menor vence</p>
            </div>
            <div class="attr-buttons">
              ${data.attributes.map((a) => {
                const dir = selectedAttr === a.key && pendingNitro ? (a.direction === 'high' ? 'low' : 'high') : a.direction;
                const strength = attrStrength(card.values[a.key], a);
                return `
                  <button class="attr-btn ${selectedAttr === a.key ? 'selected' : ''}" data-attr="${a.key}">
                    <span class="attr-btn-icon">${attrIcon(a.key)}</span>
                    <span class="attr-btn-main">
                      <span class="attr-btn-label">${esc(a.label)}</span>
                      <span class="attr-btn-value">${formatBtnValue(card.values[a.key], a)}</span>
                      <span class="attr-strength" aria-hidden="true"><span class="attr-strength-fill" style="width:${strength}%"></span></span>
                    </span>
                    <span class="attr-btn-dir ${dir}">${dir === 'high' ? '▲ maior' : '▼ menor'}</span>
                  </button>
                `;
              }).join('')}
            </div>
            <p class="strength-legend">Barra = força estimada no baralho</p>
            ${canNitro ? `
              <label class="nitro-choice ${pendingNitro ? 'on' : ''}">
                <input type="checkbox" id="nitroToggleRound" ${pendingNitro ? 'checked' : ''} />
                <span><strong>⚡ Usar Reviravolta</strong> — inverte a direção do atributo nesta rodada (1x na partida)</span>
              </label>
            ` : ''}
            <button id="confirmAttr" class="btn primary big" ${!selectedAttr ? 'disabled' : ''}>
              ${pendingNitro && effectiveDir
                ? `Comparar: ${effectiveDir === 'high' ? '▲ maior' : '▼ menor'} valor vence`
                : (chosenAttr ? `Comparar cartas — ${chosenAttr.direction === 'high' ? '▲ maior' : '▼ menor'} vence` : 'Comparar cartas')}
            </button>
          </div>
        </div>
      </section>
    </div>
  `;

  bindTopbar();
  app.querySelectorAll('[data-attr]').forEach((btn) => {
    btn.addEventListener('click', () => { selectedAttr = btn.getAttribute('data-attr'); render(); });
  });
  const nitroChk = document.getElementById('nitroToggleRound');
  if (nitroChk) nitroChk.addEventListener('change', (e) => { pendingNitro = e.target.checked; render(); });
  document.getElementById('confirmAttr').addEventListener('click', () => {
    if (!selectedAttr) return;
    const tieIdsNow = getTieContenders(state);
    try {
      playRound(state, selectedAttr, data.attributes, tieIdsNow, pendingNitro);
      selectedAttr = null;
      pendingNitro = false;
      render();
    } catch (err) { alert(err.message); }
  });
}

function renderReveal() {
  const r = state.lastResult;
  if (!r) { state.phase = 'privacy'; return render(); }
  const baseAttr = attrByKey(r.attributeKey);
  const attr = { ...baseAttr, direction: r.inverted ? (baseAttr.direction === 'high' ? 'low' : 'high') : baseAttr.direction };
  const winner = r.entries.find((e) => e.winner);
  const isGameOver = state.phase === 'gameover';
  const tieIds = r.tie ? r.tiePlayerIds : null;
  const tieNames = tieIds ? tieIds.map((id) => state.players.find((p) => p.id === id)?.name || '').filter(Boolean) : [];

  const isBlocked = (e) => r.trunfoBlocked && e.card.letter !== 'A';
  const trunfoPriority = r.trunfoPlayed && !r.trunfoBlocked;
  const isBetter = (va, vb) => (attr.direction === 'high' ? va > vb : va < vb);

  // Pool used for proportional bars (non-blocked, non-special-trunfo entries in trunfo rounds)
  const rankPool = r.entries.filter((e) => !isBlocked(e) && !(trunfoPriority && e.card.isTrunfo));
  const poolValues = rankPool.map((e) => Number(e.value));
  const minV = poolValues.length ? Math.min(...poolValues) : 0;
  const maxV = poolValues.length ? Math.max(...poolValues) : 0;
  const spanV = maxV - minV;

  const entryMeta = r.entries.map((e) => {
    if (isBlocked(e)) {
      return { rankText: e.card.isTrunfo ? 'Bloqueada' : 'Fora', pct: 12, special: false, blocked: true };
    }
    if (trunfoPriority && e.card.isTrunfo) {
      return { rankText: 'TRUNFO ★', pct: 100, special: true, blocked: false };
    }
    const v = Number(e.value);
    const betterCount = rankPool.filter((o) => isBetter(Number(o.value), v)).length;
    const rank = betterCount + 1;
    const prop = spanV > 0 ? (attr.direction === 'high' ? (v - minV) / spanV : (maxV - v) / spanV) : 1;
    const pct = Math.round(12 + 88 * Math.max(0, Math.min(1, prop)));
    return { rankText: `${rank}º`, pct, special: false, blocked: false };
  });

  app.innerHTML = `
    <div class="shell game-shell">
      ${topbar()}
      ${renderScoreboard()}

      <section class="reveal-panel">
        <div class="reveal-head">
          <div class="reveal-head-top">
            <p class="eyebrow">Atributo disputado</p>
          </div>
          <h2 class="reveal-attr"><span class="attr-hero-icon">${attrIcon(attr.key)}</span> ${esc(attr.label)} <span class="dir-pill ${attr.direction}">${attr.direction === 'high' ? '▲ maior vence' : '▼ menor vence'}</span></h2>
          ${r.inverted ? '<div class="banner nitro-banner">⚡ Reviravolta ativada — direção invertida!</div>' : ''}
          ${r.trunfoPlayed ? `<div class="banner trunfo-banner">${r.trunfoBlocked ? '🛡️ Trunfo bloqueado por carta A! Disputa entre as cartas A.' : '⭐ SUPER TRUNFO na mesa!'}</div>` : ''}
          <div class="result-banner ${winner ? 'win' : ''} ${r.tie ? 'tie' : ''}">
            ${winner
              ? `🏆 <strong>${winner.playerName && state.players.find((p) => p.id === winner.playerId)?.isAI ? '🤖 ' : ''}${esc(winner.playerName)}</strong> venceu a rodada com <strong>${esc(winner.card.name)}</strong> (${esc(formatValue(winner.value, attr))})`
              : `🤝 Empate! ${esc(tieNames.join(' × '))} vão desempatar. As ${r.entries.length} cartas ficaram no monte de disputa.`}
          </div>
          <div class="reveal-actions">
            ${isGameOver
              ? `<button class="btn primary big" id="toGameOver">Ver resultado final</button>`
              : `<button class="btn primary big" id="nextRound">${r.tie ? 'Fazer desempate' : 'Próxima rodada'}</button>`}
            <button type="button" class="btn ghost focus-attr-btn" id="toggleFocusAttr">Focar no atributo</button>
          </div>
        </div>

        <div class="reveal-cards">
          ${r.entries.map((e, idx) => {
            const m = entryMeta[idx];
            return `
            <div class="reveal-entry" style="--i:${idx}">
              <div class="reveal-owner ${e.winner ? 'winner' : ''}">
                <span class="owner-name">${state.players.find((p) => p.id === e.playerId)?.isAI ? '🤖 ' : ''}${esc(e.playerName)}</span>
                ${e.winner ? '<span class="owner-badge">Venceu</span>' : ''}
                ${!e.winner && r.tie && tieIds && tieIds.includes(e.playerId) ? '<span class="owner-badge tie-badge">Empatado</span>' : ''}
                ${!e.winner && e.reason && !(r.tie && tieIds && tieIds.includes(e.playerId)) ? `<span class="owner-reason">${esc(e.reason)}</span>` : ''}
                ${e.reused ? '<span class="owner-reason">carta reutilizada</span>' : ''}
              </div>
              <div class="compare-rank ${e.winner ? 'is-win' : ''} ${m.blocked ? 'is-blocked' : ''}">
                <span class="compare-pos">${m.rankText}</span>
                <span class="compare-bar"><span class="compare-bar-fill ${e.winner ? 'win' : ''} ${m.special ? 'trunfo-bar' : ''}" style="width:${m.pct}%"></span></span>
              </div>
              ${renderCard(e.card, { highlightKey: r.attributeKey, showValues: true, compact: true, winner: e.winner, dim: !e.winner && !r.tie, inverted: r.inverted })}
              <button type="button" class="expand-card-btn">Ver todos</button>
            </div>
          `; }).join('')}
        </div>


      </section>
    </div>
  `;

  bindTopbar();
  const focusBtn = document.getElementById('toggleFocusAttr');
  if (focusBtn) focusBtn.addEventListener('click', () => {
    const cardsEl = document.querySelector('.reveal-cards');
    if (!cardsEl) return;
    const on = !cardsEl.classList.contains('focus-mode');
    cardsEl.classList.toggle('focus-mode', on);
    focusBtn.textContent = on ? 'Mostrar todos' : 'Focar no atributo';
    focusBtn.classList.toggle('active', on);
  });
  app.querySelectorAll('.expand-card-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const entry = btn.closest('.reveal-entry');
      if (!entry) return;
      const expanded = entry.classList.toggle('expanded');
      btn.textContent = expanded ? 'Ocultar' : 'Ver todos';
    });
  });
  const next = document.getElementById('nextRound');
  if (next) next.addEventListener('click', () => { continueAfterReveal(state); proceedTurn(); });
  const end = document.getElementById('toGameOver');
  if (end) end.addEventListener('click', () => { state.phase = 'gameover'; render(); });
}

function renderGameOver() {
  const winner = state.players.find((p) => p.id === state.winnerId);
  const ranking = [...state.players].sort((a, b) => b.pile.length - a.pile.length);
  const confettiColors = ['#d7a23a', '#e8c163', '#2563eb', '#5ea5fa', '#34d399'];
  app.innerHTML = `
    <div class="shell">
      <div class="confetti" aria-hidden="true">
        ${Array.from({ length: 24 }, (_, i) => `<span style="--x:${(i * 37) % 100}vw; --delay:${(i % 8) * 0.35}s; --dur:${3.2 + (i % 5) * 0.5}s; --c:${confettiColors[i % confettiColors.length]}"></span>`).join('')}
      </div>
      <section class="panel gameover-panel">
        <p class="eyebrow">Fim de jogo</p>
        <h2 class="winner-title">🏆 ${winner ? esc(winner.name) : 'Empate'} ${winner ? 'venceu!' : ''}</h2>
        <p class="lede">${winner ? `${esc(winner.name)} ficou com todas as ${winner.pile.length} cartas.` : 'A partida terminou sem um vencedor único.'}</p>

        <div class="ranking">
          ${ranking.map((p, i) => `
            <div class="rank-row ${i === 0 ? 'first' : ''}">
              <span class="rank-pos">${i + 1}º</span>
              <span class="rank-name">${esc(p.name)}</span>
              <span class="rank-cards">${p.pile.length} cartas</span>
            </div>
          `).join('')}
        </div>

        <div class="log-box">
          <h3>Últimas jogadas</h3>
          <ul>${state.log.slice(0, 8).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
        </div>

        <div class="setup-actions">
          <button class="btn primary" id="playAgain">Jogar de novo</button>
          <button class="btn ghost" id="backHome">Voltar ao início</button>
        </div>
      </section>
    </div>
  `;
  document.getElementById('playAgain').addEventListener('click', () => {
    const names = state.players.map((p) => p.name);
    const flags = state.players.map((p) => !!p.isAI);
    state = createGame(names, data.cards, Math.random, { nitro: state.nitroMode, aiFlags: flags });
    selectedAttr = null;
    pendingNitro = false;
    proceedTurn();
  });
  document.getElementById('backHome').addEventListener('click', () => { clearSavedState(); state = null; render(); });
}

render();
