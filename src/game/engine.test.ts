import { describe, expect, it } from 'vitest';
import { PLAYER_COLORS } from './content';
import {
  createInitialGame,
  getTotalPoints,
  getWinners,
  placeDrawnTile,
  resolvePendingCard,
  rollBuildingDice,
  rollRaceDice,
  validatePlayers,
} from './engine';
import type {
  Card,
  CardEffect,
  CharacterKind,
  GameState,
  PlayerSetup,
  TileKind,
} from './types';

function makePlayers(count = 2): PlayerSetup[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `player-${index + 1}`,
    name: `Player ${index + 1}`,
    color: PLAYER_COLORS[index].value,
  }));
}

function newGame(playerCount = 2, totalTiles = 12): GameState {
  return createInitialGame(makePlayers(playerCount), totalTiles, () => 0.25);
}

function racingGame(playerCount: number, kinds: TileKind[]): GameState {
  const state = newGame(playerCount, kinds.length);
  state.phase = 'racing';
  state.tiles = kinds.map((kind, index) => ({ id: `test-tile-${index + 1}`, kind }));
  state.tileBag = [];
  state.drawnTiles = [];
  state.currentPlayerIndex = 0;
  state.buildStep = 'roll';
  state.raceStep = 'roll';
  state.dieValue = null;
  return state;
}

function testCard(character: CharacterKind, effect: CardEffect): Card {
  return {
    id: `test-card-${character}-${effect.type}`,
    character,
    title: 'Test card',
    description: 'Test effect',
    effect,
  };
}

function placeAllDrawnTiles(state: GameState): GameState {
  let next = state;
  for (const tile of [...state.drawnTiles]) {
    next = placeDrawnTile(next, tile.id);
  }
  return next;
}

describe('player setup', () => {
  it('accepts 2–4 uniquely named players', () => {
    expect(validatePlayers(makePlayers(2))).toBeNull();
    expect(validatePlayers(makePlayers(4))).toBeNull();
    expect(validatePlayers(makePlayers(1))).toMatch(/2 and 4/);
  });

  it('rejects blank or duplicate names and duplicate colors', () => {
    const blank = makePlayers();
    blank[0].name = '   ';
    expect(validatePlayers(blank)).toMatch(/name/);

    const duplicateName = makePlayers();
    duplicateName[1].name = duplicateName[0].name.toUpperCase();
    expect(validatePlayers(duplicateName)).toMatch(/unique/);

    const duplicateColor = makePlayers();
    duplicateColor[1].color = duplicateColor[0].color;
    expect(validatePlayers(duplicateColor)).toMatch(/colors must be unique/);
  });

  it('creates a shuffled track and four character decks', () => {
    const state = newGame(4, 36);
    expect(state.phase).toBe('building');
    expect(state.players).toHaveLength(4);
    expect(state.tileBag).toHaveLength(36);
    expect(state.tiles).toHaveLength(0);
    expect(state.players.every((player) => player.position === 0)).toBe(true);
    expect(Object.values(state.decks).every((deck) => deck.length === 8)).toBe(true);
  });
});

describe('track construction', () => {
  it('draws the rolled number and lets the player choose placement order', () => {
    const original = newGame();
    let state = rollBuildingDice(original, 3);
    expect(original.drawnTiles).toHaveLength(0);
    expect(original.tileBag).toHaveLength(12);
    expect(state.drawnTiles).toHaveLength(3);
    expect(state.tileBag).toHaveLength(9);

    const chosenTile = state.drawnTiles[1];
    state = placeDrawnTile(state, chosenTile.id);
    expect(state.tiles[0].id).toBe(chosenTile.id);
    expect(state.drawnTiles).toHaveLength(2);
    expect(state.currentPlayerIndex).toBe(0);

    state = placeAllDrawnTiles(state);
    expect(state.tiles).toHaveLength(3);
    expect(state.currentPlayerIndex).toBe(1);
    expect(state.buildStep).toBe('roll');
  });

  it('passes the turn on a wrong final roll and awards 5 points for an exact finish', () => {
    let state = newGame(2, 8);
    state.tiles = state.tileBag.splice(0, 6);

    state = rollBuildingDice(state, 3);
    expect(state.tiles).toHaveLength(6);
    expect(state.drawnTiles).toHaveLength(0);
    expect(state.currentPlayerIndex).toBe(1);

    state = rollBuildingDice(state, 2);
    expect(state.drawnTiles).toHaveLength(2);
    state = placeAllDrawnTiles(state);

    expect(state.phase).toBe('racing');
    expect(state.tiles).toHaveLength(8);
    expect(state.tileBag).toHaveLength(0);
    expect(state.players[0].score.construction).toBe(0);
    expect(state.players[1].score.construction).toBe(5);
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.players.every((player) => player.position === 0)).toBe(true);
    expect(() => placeDrawnTile(state, 'tile-1')).toThrow(/No drawn tile/);
  });

  it('rejects invalid die values', () => {
    const state = newGame();
    expect(() => rollBuildingDice(state, 0)).toThrow(/1 to 6/);
    expect(() => rollBuildingDice(state, 7)).toThrow(/1 to 6/);
    expect(() => rollRaceDice(racingGame(2, ['blank']), 1.5)).toThrow(/whole number/);
  });
});

describe('race and tile scoring', () => {
  it('awards honey tile points immediately and passes the turn', () => {
    let state = racingGame(2, ['honey2', 'blank']);
    state = rollRaceDice(state, 1);
    expect(state.players[0].position).toBe(1);
    expect(state.players[0].score.tiles).toBe(2);
    expect(getTotalPoints(state.players[0])).toBe(2);
    expect(state.pendingCard).toBeNull();
    expect(state.currentPlayerIndex).toBe(1);
  });

  it('draws a matching character card and waits before passing the turn', () => {
    let state = racingGame(2, ['bamse', 'blank', 'blank']);
    const card = testCard('bamse', { type: 'points', amount: 2 });
    state.decks.bamse = [card];

    state = rollRaceDice(state, 1);
    expect(state.pendingCard?.id).toBe(card.id);
    expect(state.raceStep).toBe('card');
    expect(state.currentPlayerIndex).toBe(0);

    state = resolvePendingCard(state);
    expect(state.players[0].score.cards).toBe(2);
    expect(state.pendingCard).toBeNull();
    expect(state.discards.bamse.map((discard) => discard.id)).toContain(card.id);
    expect(state.currentPlayerIndex).toBe(1);
  });

  it('grants an extra roll without advancing the player', () => {
    let state = racingGame(2, ['skalman', 'blank', 'blank']);
    state.decks.skalman = [testCard('skalman', { type: 'extraTurn' })];
    state = rollRaceDice(state, 1);
    state = resolvePendingCard(state);
    expect(state.currentPlayerIndex).toBe(0);
    expect(state.raceStep).toBe('roll');
    expect(state.players[0].extraTurn).toBe(false);
  });

  it('skips a player who received a cat nap', () => {
    let state = racingGame(3, ['blank', 'blank', 'blank']);
    state.players[1].skipTurns = 1;
    state = rollRaceDice(state, 1);
    expect(state.players[1].skipTurns).toBe(0);
    expect(state.currentPlayerIndex).toBe(2);
    expect(state.log.some((entry) => entry.message.includes('Player 2 misses this turn'))).toBe(true);
  });

  it('allows card movement to finish without chaining another tile', () => {
    let state = racingGame(2, ['bamse', 'honey3', 'blank']);
    state.decks.bamse = [testCard('bamse', { type: 'move', amount: 5 })];
    state = rollRaceDice(state, 1);
    state = resolvePendingCard(state);
    expect(state.players[0].finished).toBe(true);
    expect(state.players[0].finishPosition).toBe(1);
    expect(state.players[0].score.finish).toBe(5);
    expect(state.players[0].score.tiles).toBe(0);
    expect(state.currentPlayerIndex).toBe(1);
  });

  it('swaps with the leading active player', () => {
    let state = racingGame(3, ['katt', 'blank', 'blank', 'blank']);
    state.players[1].position = 3;
    state.decks.katt = [testCard('katt', { type: 'swapWithLeader' })];
    state = rollRaceDice(state, 1);
    state = resolvePendingCard(state);
    expect(state.players[0].position).toBe(3);
    expect(state.players[1].position).toBe(1);
  });

  it('never reduces a total score below zero', () => {
    let state = racingGame(2, ['katt', 'blank']);
    state.decks.katt = [testCard('katt', { type: 'points', amount: -1 })];
    state = rollRaceDice(state, 1);
    state = resolvePendingCard(state);
    expect(getTotalPoints(state.players[0])).toBe(0);
  });
});

describe('finishing and final scores', () => {
  it('awards 5, 4, 3, and 2 points and ends after everyone finishes', () => {
    let state = racingGame(4, ['blank']);
    for (let turn = 0; turn < 4; turn += 1) {
      state = rollRaceDice(state, 6);
    }

    expect(state.phase).toBe('finished');
    expect(state.finishOrder).toEqual(['player-1', 'player-2', 'player-3', 'player-4']);
    expect(state.players.map((player) => player.score.finish)).toEqual([5, 4, 3, 2]);
    expect(state.players.map((player) => player.finishPosition)).toEqual([1, 2, 3, 4]);
    expect(getWinners(state.players).map((player) => player.id)).toEqual(['player-1']);
  });

  it('returns all players tied for the high score', () => {
    const state = newGame(3);
    state.players[0].score.cards = 4;
    state.players[1].score.tiles = 4;
    state.players[2].score.cards = 2;
    expect(getWinners(state.players).map((player) => player.id)).toEqual(['player-1', 'player-2']);
  });
});
