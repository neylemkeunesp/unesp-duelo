#!/usr/bin/env python3
"""Monte Carlo balance check that mirrors src/game/rules.js.

Simulates random-attribute games (worst case for balance) and reports win rates,
round lengths, timeouts, and card conservation.
"""
import json
import random
import sys
from collections import Counter

data = json.load(open('src/data/cards.json'))
cards = data['cards']
attrs = data['attributes']


def better(a, b, attr):
    if attr['direction'] == 'high':
        return (a > b) - (a < b)
    return (a < b) - (a > b)


def play_game(n_players=4, seed=0, max_rounds=600):
    rng = random.Random(seed)
    deck = cards[:]
    rng.shuffle(deck)
    piles = [[] for _ in range(n_players)]
    for i, c in enumerate(deck):
        piles[i % n_players].append(c)
    current = rng.randrange(n_players)
    pile = []
    tie_ids = None
    last_played = {}
    rounds = 0

    def total():
        return sum(len(p) for p in piles) + len(pile)

    while rounds < max_rounds:
        alive = [i for i in range(n_players) if piles[i]]
        if len(alive) <= 1:
            winner = alive[0] if alive else None
            if winner is not None:
                piles[winner].extend(pile)
                pile = []
            return winner, rounds, total()
        guard = 0
        while not piles[current] and guard < n_players:
            current = (current + 1) % n_players
            guard += 1
        attr = rng.choice(attrs)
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
        blocked = False
        if trunfo:
            tpi, tc = trunfo[0]
            if tc['letter'] != 'A' and a_cards:
                eligible = a_cards
                blocked = True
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
        if total() != 32:
            raise RuntimeError(f'Card conservation violated on round {rounds}: {total()}')

    counts = [(len(p), i) for i, p in enumerate(piles)]
    counts.sort(reverse=True)
    return counts[0][1], rounds, total()


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
    wins = Counter()
    lengths = []
    timeouts = 0
    for seed in range(n):
        w, r, _ = play_game(4, seed=seed)
        if w is not None:
            wins[w] += 1
        lengths.append(r)
        if r >= 600:
            timeouts += 1
    print(f'Games: {n} (4 players, random attribute, random start)')
    print(f'Avg rounds: {sum(lengths)/len(lengths):.1f}  min:{min(lengths)}  max:{max(lengths)}  timeouts:{timeouts}')
    for p in range(4):
        print(f'  P{p+1} wins: {wins[p]} ({wins[p]/n*100:.1f}%)')


if __name__ == '__main__':
    main()
