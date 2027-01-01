import {
  CARD_TEMPLATES,
  CHARACTER_KINDS,
  FINISH_BONUSES,
  TILE_DETAILS,
  TILE_PATTERN,
} from './content';
import type {
  Card,
  CharacterKind,
  GameState,
  Player,
  PlayerSetup,
  ScoreBreakdown,
  Tile,
  TileKind,
} from './types';

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export function rollDie(random: () => number = Math.random): number {
  return Math.floor(random() * 6) + 1;
}

export function validatePlayers(players: PlayerSetup[]): string | null {
  if (players.length < 2 || players.length > 4) {
    return 'Choose between 2 and 4 players.';
  }
  if (players.some((player) => player.name.trim().length === 0)) {
    return 'Give every player a name.';
  }
  const names = players.map((player) => player.name.trim().toLocaleLowerCase());
  if (new Set(names).size !== names.length) {
    return 'Player names must be unique.';
  }
  if (players.some((player) => !player.color)) {
    return 'Choose a color for every player.';
  }
  if (new Set(players.map((player) => player.color)).size !== players.length) {
    return 'Player colors must be unique.';
  }
  return null;
}

function createTileBag(totalTiles: number): Tile[] {
  const kinds: TileKind[] = [];
  for (let index = 0; index < totalTiles; index += 1) {
    kinds.push(TILE_PATTERN[index % TILE_PATTERN.length]);
  }
  return kinds.map((kind, index) => ({ id: `tile-${index + 1}`, kind }));
}

function createDecks(random: () => number): Record<CharacterKind, Card[]> {
  const decks = {} as Record<CharacterKind, Card[]>;
  for (const character of CHARACTER_KINDS) {
    const cards = CARD_TEMPLATES[character].flatMap((template, templateIndex) =>
      [0, 1].map((copy) => ({
        ...structuredClone(template),
        id: `card-${character}-${templateIndex + 1}-${copy + 1}`,
        character,
      })),
    );
    decks[character] = shuffle(cards, random);
  }
  return decks;
}

export function createInitialGame(
  setups: PlayerSetup[],
  totalTiles = 36,
  random: () => number = Math.random,
): GameState {
  const validationError = validatePlayers(setups);
  if (validationError) {
    throw new Error(validationError);
  }
  if (!Number.isInteger(totalTiles) || totalTiles < 1) {
    throw new Error('The track must contain at least one tile.');
  }

  const players: Player[] = setups.map((setup, index) => ({
    id: setup.id || `player-${index + 1}`,
    name: setup.name.trim(),
    color: setup.color,
    position: 0,
    score: { construction: 0, tiles: 0, cards: 0, finish: 0 },
    finished: false,
    finishPosition: null,
    skipTurns: 0,
    extraTurn: false,
  }));
  const discards = {} as Record<CharacterKind, Card[]>;
  for (const character of CHARACTER_KINDS) {
    discards[character] = [];
  }

  const game: GameState = {
    phase: 'building',
    players,
    tiles: [],
    tileBag: shuffle(createTileBag(totalTiles), random),
    drawnTiles: [],
    totalTiles,
    currentPlayerIndex: 0,
    buildStep: 'roll',
    raceStep: 'roll',
    dieValue: null,
    pendingCard: null,
    lastCard: null,
    decks: createDecks(random),
    discards,
    finishOrder: [],
    log: [],
    logSequence: 0,
  };
  addLog(game, `${players[0].name} starts building the track.`);
  return game;
}

function copyState(state: GameState): GameState {
  return structuredClone(state);
}

function addLog(state: GameState, message: string, playerId?: string): void {
  state.log.push({ id: state.logSequence, message, playerId });
  state.logSequence += 1;
  state.log = state.log.slice(-40);
}

function assertDie(value: number): void {
  if (!Number.isInteger(value) || value < 1 || value > 6) {
    throw new Error('A die roll must be a whole number from 1 to 6.');
  }
}

export function getCurrentPlayer(state: GameState): Player {
  return state.players[state.currentPlayerIndex];
}

export function getRemainingTiles(state: GameState): number {
  return state.totalTiles - state.tiles.length;
}

export function getEndPosition(state: GameState): number {
  return state.totalTiles + 1;
}

export function getTileAtPosition(state: GameState, position: number): Tile | null {
  if (position < 1 || position > state.totalTiles) {
    return null;
  }
  return state.tiles[position - 1];
}

export function getTotalPoints(player: Player): number {
  return Object.values(player.score).reduce((total, points) => total + points, 0);
}

export function getWinners(players: Player[]): Player[] {
  const highScore = Math.max(...players.map(getTotalPoints));
  return players.filter((player) => getTotalPoints(player) === highScore);
}

function adjustCardPoints(player: Player, amount: number): number {
  const previousTotal = getTotalPoints(player);
  const newTotal = Math.max(0, previousTotal + amount);
  const actualChange = newTotal - previousTotal;
  player.score.cards += actualChange;
  return actualChange;
}

function advanceBuildingTurn(state: GameState): void {
  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
  state.buildStep = 'roll';
  state.drawnTiles = [];
}

export function rollBuildingDice(
  state: GameState,
  value: number = rollDie(),
): GameState {
  if (state.phase !== 'building' || state.buildStep !== 'roll') {
    throw new Error('The track is not waiting for a building roll.');
  }
  assertDie(value);
  const next = copyState(state);
  const player = getCurrentPlayer(next);
  const remaining = getRemainingTiles(next);
  next.dieValue = value;

  if (remaining <= 6 && value !== remaining) {
    addLog(
      next,
      `${player.name} rolled ${value}. Exactly ${remaining} ${remaining === 1 ? 'tile is' : 'tiles are'} needed, so the turn passes.`,
      player.id,
    );
    advanceBuildingTurn(next);
    return next;
  }

  next.drawnTiles = next.tileBag.splice(0, value);
  next.buildStep = 'place';
  addLog(next, `${player.name} rolled ${value} and drew ${value} ${value === 1 ? 'tile' : 'tiles'}.`, player.id);
  return next;
}

function finishPlayer(state: GameState, player: Player): void {
  if (player.finished) {
    return;
  }
  player.finished = true;
  player.position = getEndPosition(state);
  player.finishPosition = state.finishOrder.length + 1;
  const bonus = FINISH_BONUSES[player.finishPosition - 1] ?? 0;
  player.score.finish += bonus;
  state.finishOrder.push(player.id);
  addLog(state, `${player.name} finished ${player.finishPosition}${player.finishPosition === 1 ? 'st' : player.finishPosition === 2 ? 'nd' : player.finishPosition === 3 ? 'rd' : 'th'} and earned ${bonus} bonus points!`, player.id);
}

function movePlayer(state: GameState, player: Player, amount: number): void {
  player.position = Math.max(0, Math.min(getEndPosition(state), player.position + amount));
  if (player.position === getEndPosition(state)) {
    finishPlayer(state, player);
  }
}

export function placeDrawnTile(state: GameState, tileId: string): GameState {
  if (state.phase !== 'building' || state.buildStep !== 'place') {
    throw new Error('No drawn tile is waiting to be placed.');
  }
  const next = copyState(state);
  const tileIndex = next.drawnTiles.findIndex((tile) => tile.id === tileId);
  if (tileIndex === -1) {
    throw new Error('That tile is not in the current draw.');
  }
  const player = getCurrentPlayer(next);
  const [tile] = next.drawnTiles.splice(tileIndex, 1);
  next.tiles.push(tile);
  addLog(next, `${player.name} placed ${TILE_DETAILS[tile.kind].label}.`, player.id);

  if (next.tiles.length === next.totalTiles) {
    player.score.construction += 5;
    addLog(next, `${player.name} placed the last tile and earned 5 victory points!`, player.id);
    next.phase = 'racing';
    next.buildStep = 'roll';
    next.raceStep = 'roll';
    next.dieValue = null;
    next.currentPlayerIndex = (next.currentPlayerIndex + 1) % next.players.length;
    addLog(next, `The green start and red end tiles are in place. ${getCurrentPlayer(next).name} starts the race!`);
  } else if (next.drawnTiles.length === 0) {
    advanceBuildingTurn(next);
  }
  return next;
}

function drawCard(state: GameState, character: CharacterKind, random: () => number): Card {
  if (state.decks[character].length === 0) {
    state.decks[character] = shuffle(state.discards[character], random);
    state.discards[character] = [];
  }
  const card = state.decks[character].shift();
  if (!card) {
    throw new Error(`No ${character} cards are available.`);
  }
  return card;
}

function advanceRaceTurn(state: GameState): void {
  while (true) {
    if (state.finishOrder.length === state.players.length) {
      state.phase = 'finished';
      state.raceStep = 'roll';
      state.pendingCard = null;
      const winners = getWinners(state.players);
      addLog(state, winners.length === 1 ? `${winners[0].name} wins the honey hunt!` : `The honey hunt ends in a tie between ${winners.map((player) => player.name).join(' and ')}!`);
      return;
    }
    state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
    const player = getCurrentPlayer(state);
    if (player.finished) {
      continue;
    }
    if (player.skipTurns > 0) {
      player.skipTurns -= 1;
      addLog(state, `${player.name} misses this turn.`, player.id);
      continue;
    }
    state.raceStep = 'roll';
    state.pendingCard = null;
    return;
  }
}

export function rollRaceDice(
  state: GameState,
  value: number = rollDie(),
  random: () => number = Math.random,
): GameState {
  if (state.phase !== 'racing' || state.raceStep !== 'roll' || state.pendingCard) {
    throw new Error('The race is not waiting for a roll.');
  }
  assertDie(value);
  const next = copyState(state);
  const player = getCurrentPlayer(next);
  if (player.finished) {
    throw new Error('A finished player cannot roll.');
  }
  next.dieValue = value;
  addLog(next, `${player.name} rolled ${value}.`, player.id);
  movePlayer(next, player, value);

  if (player.finished) {
    advanceRaceTurn(next);
    return next;
  }

  const tile = getTileAtPosition(next, player.position);
  if (tile) {
    const details = TILE_DETAILS[tile.kind];
    if (details.points > 0) {
      player.score.tiles += details.points;
      addLog(next, `${player.name} found ${details.label} and gained ${details.points} ${details.points === 1 ? 'point' : 'points'}.`, player.id);
    }
    if (details.character) {
      const card = drawCard(next, details.character, random);
      next.pendingCard = card;
      next.lastCard = card;
      next.raceStep = 'card';
      addLog(next, `${player.name} drew a ${details.label.replace(' tile', '')} card.`, player.id);
      return next;
    }
  }

  advanceRaceTurn(next);
  return next;
}

export function resolvePendingCard(state: GameState): GameState {
  if (state.phase !== 'racing' || state.raceStep !== 'card' || !state.pendingCard) {
    throw new Error('There is no card waiting to be resolved.');
  }
  const next = copyState(state);
  const card = next.pendingCard;
  if (!card) {
    throw new Error('There is no card waiting to be resolved.');
  }
  const player = getCurrentPlayer(next);

  switch (card.effect.type) {
    case 'points': {
      const change = adjustCardPoints(player, card.effect.amount);
      addLog(next, `${player.name} ${change >= 0 ? 'gained' : 'lost'} ${Math.abs(change)} card ${Math.abs(change) === 1 ? 'point' : 'points'}.`, player.id);
      break;
    }
    case 'move': {
      movePlayer(next, player, card.effect.amount);
      addLog(next, `${player.name} moved ${card.effect.amount > 0 ? 'forward' : 'back'} ${Math.abs(card.effect.amount)} ${Math.abs(card.effect.amount) === 1 ? 'space' : 'spaces'}.`, player.id);
      break;
    }
    case 'extraTurn': {
      player.extraTurn = true;
      break;
    }
    case 'skipTurn': {
      player.skipTurns += 1;
      addLog(next, `${player.name} will miss the next turn.`, player.id);
      break;
    }
    case 'swapWithLeader': {
      const leader = next.players
        .filter((candidate) => candidate.id !== player.id && !candidate.finished)
        .sort((a, b) => b.position - a.position)[0];
      if (leader && leader.position > player.position) {
        const previousPosition = player.position;
        player.position = leader.position;
        leader.position = previousPosition;
        addLog(next, `${player.name} swapped places with ${leader.name}.`, player.id);
      } else {
        adjustCardPoints(player, 1);
        addLog(next, `${player.name} is already leading and gained 1 point.`, player.id);
      }
      break;
    }
  }

  next.discards[card.character].push(card);
  next.pendingCard = null;
  next.raceStep = 'roll';

  if (player.finished) {
    advanceRaceTurn(next);
  } else if (player.extraTurn) {
    player.extraTurn = false;
    addLog(next, `${player.name} takes an extra roll!`, player.id);
  } else {
    advanceRaceTurn(next);
  }
  return next;
}

export function getScoreBreakdown(player: Player): ScoreBreakdown {
  return { ...player.score };
}
