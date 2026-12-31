#!/usr/bin/env python3
"""Static + dynamic balance analysis for Garagem BR.

Static: pairwise 32x32 comparison over the 5 attributes.
Dynamic: Monte Carlo games with different chooser strategies, mirroring
src/game/rules.js (random starting player, tie-break among tied players,
reuse of last card when out of cards, card conservation check).
"""
import json
import sys
from collections import Counter

data = json.load(open('src/data/cards.json'))
cards = data['cards']
attrs = data['attributes']


def better(val_a, val_b, attr):
    if val_a == val_b:
        return 0
    if attr['direction'] == 'high':
        return 1 if val_a > val_b else -1
    return 1 if val_a < val_b else -1


def static_matrix():
    wins = Counter()
    losses = Counter()
    unbeatable = []
    useless = []
    for a in cards:
        for b in cards:
            if a['id'] == b['id']:
                continue
            w = sum(1 for x in attrs if better(a['values'][x['key']], b['values'][x['key']], x) == 1)
            l = sum(1 for x in attrs if better(a['values'][x['key']], b['values'][x['key']], x) == -1)
            wins[a['id']] += w
            losses[a['id']] += l
            if w == len(attrs):
                unbeatable.append((a['id'], b['id']))
            if l == len(attrs):
                useless.append((a['id'], b['id']))
    return wins, losses, unbeatable, useless


def play_game(n_players=4, seed=0, strategy='random', max_rounds=600):
    import random
    rng = random.Random(seed)
    deck = cards[:]
    rng.shuffle(deck)
    piles = [list(deck[i::n_players]) for i in range(n_players)]
    current = rng.randrange(n_players)
    pile = []
    tie_ids = None
    last_played = {}
    rounds = 0

    def prob(a, card):
        v = card['values'][a['key']]
        vals = [c['values'][a['key']] for c in cards if c['id'] != card['id']]
        if a['direction'] == 'high':
            return sum(1 for x in vals if v > x) / len(vals)
        return sum(1 for x in vals if v < x) / len(vals)

    def choose_attr(card):
        if strategy == 'random':
            return rng.choice(attrs)
        if strategy in ('highest', 'smart'):
            return max(attrs, key=lambda a: prob(a, card))
        if strategy == 'hybrid':
            ranked = sorted(attrs, key=lambda a: prob(a, card), reverse=True)
            return rng.choice(ranked[:2])
        raise ValueError(strategy)

    while rounds < max_rounds:
        alive = [i for i in range(n_players) if piles[i]]
        if len(alive) <= 1:
            winner = alive[0] if alive else None
            if winner is not None:
                piles[winner].extend(pile)
                pile = []
            return winner, rounds
        guard = 0
        while not piles[current] and guard < n_players:
            current = (current + 1) % n_players
            guard += 1
        attr = choose_attr(piles[current][0])
        contenders = tie_ids if tie_ids is not None else alive
        entries = []
        fresh = []
        for pi in contenders:
            had_card = bool(piles[pi])
            card = piles[pi].pop(0) if had_card else last_played.get(pi)
            if card is None:
                raise RuntimeError(f'No card for player {pi} in tie-break')
            last_played[pi] = card
            entries.append((pi, card))
            if had_card:
                fresh.append(card)

        trunfo = [(pi, c) for pi, c in entries if c['isTrunfo']]
        a_cards = [(pi, c) for pi, c in entries if c['letter'] == 'A']
        if trunfo:
            tpi, tc = trunfo[0]
            if tc['letter'] != 'A' and a_cards:
                eligible = a_cards
            else:
                eligible = [trunfo[0]]
        else:
            eligible = entries
        key = attr['key']
        best = eligible[0]
        for e in eligible[1:]:
            if better(e[1]['values'][key], best[1]['values'][key], attr) > 0:
                best = e
        winners = [pi for pi, c in eligible if c['values'][key] == best[1]['values'][key]]

        if len(winners) > 1:
            pile.extend(fresh)
            tie_ids = winners
            for step in range(n_players):
                idx = (current + step) % n_players
                if idx in winners:
                    current = idx
                    break
        else:
            w = winners[0]
            piles[w].extend(fresh)
            piles[w].extend(pile)
            pile = []
            tie_ids = None
            current = w
        rounds += 1
        assert sum(len(p) for p in piles) + len(pile) == len(cards)

    counts = sorted(((len(p), i) for i, p in enumerate(piles)), reverse=True)
    return counts[0][1], rounds


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
    wins, losses, unbeatable, useless = static_matrix()
    print('=== ANÁLISE ESTÁTICA (NxN pares, 5 atributos) ===')
    print(f'Pares onde A vence B em TODOS os atributos: {len(unbeatable)} de {len(cards)*(len(cards)-1)}')
    print(f'Pares onde A perde de B em TODOS os atributos: {len(useless)} de {len(cards)*(len(cards)-1)}')
    ranking = sorted(cards, key=lambda c: (wins[c['id']] - losses[c['id']]), reverse=True)
    print('Top 5 cartas (vitórias-derrotas somadas):')
    for c in ranking[:5]:
        print(f"  {c['id']:3s} {c['name'][:28]:28s} W={wins[c['id']]:3d} L={losses[c['id']]:3d} D={wins[c['id']]-losses[c['id']]:+4d}")
    print('Bottom 5:')
    for c in ranking[-5:]:
        print(f"  {c['id']:3s} {c['name'][:28]:28s} W={wins[c['id']]:3d} L={losses[c['id']]:3d} D={wins[c['id']]-losses[c['id']]:+4d}")
    spread = [wins[c['id']] - losses[c['id']] for c in cards]
    print(f'Spread estático: min={min(spread)} max={max(spread)}')

    print()
    print('=== SIMULAÇÃO DINÂMICA (4 jogadores, início aleatório, com TRUNFO e regras de desempate) ===')
    for strat in ['random', 'highest', 'smart', 'hybrid']:
        w = Counter()
        lengths = []
        timeouts = 0
        for i in range(n):
            winner, r = play_game(4, seed=i, strategy=strat)
            if winner is not None:
                w[winner] += 1
            lengths.append(r)
            if r >= 600:
                timeouts += 1
        rates = [w[p] / n * 100 for p in range(4)]
        print(f"{strat:8s}: média {sum(lengths)/len(lengths):6.1f} rodadas | min {min(lengths):3d} | max {max(lengths):3d} | timeouts {timeouts:4d}/{n} | vitórias P1..P4: " + ', '.join(f'{x:.1f}%' for x in rates))


if __name__ == '__main__':
    main()
