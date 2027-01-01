export type CharacterKind = 'bamse' | 'skalman' | 'lilleSkutt' | 'katt';

export type TileKind =
  | CharacterKind
  | 'bee'
  | 'honey1'
  | 'honey2'
  | 'honey3'
  | 'blank';

export type Phase = 'building' | 'racing' | 'finished';
export type BuildStep = 'roll' | 'place';
export type RaceStep = 'roll' | 'card';

export interface PlayerSetup {
  id: string;
  name: string;
  color: string;
}

export interface ScoreBreakdown {
  construction: number;
  tiles: number;
  cards: number;
  finish: number;
}

export interface Player extends PlayerSetup {
  position: number;
  score: ScoreBreakdown;
  finished: boolean;
  finishPosition: number | null;
  skipTurns: number;
  extraTurn: boolean;
}

export interface Tile {
  id: string;
  kind: TileKind;
}

export type CardEffect =
  | { type: 'points'; amount: number }
  | { type: 'move'; amount: number }
  | { type: 'extraTurn' }
  | { type: 'skipTurn' }
  | { type: 'swapWithLeader' };

export interface Card {
  id: string;
  character: CharacterKind;
  title: string;
  description: string;
  effect: CardEffect;
}

export interface LogEntry {
  id: number;
  message: string;
  playerId?: string;
}

export interface GameState {
  phase: Phase;
  players: Player[];
  tiles: Tile[];
  tileBag: Tile[];
  drawnTiles: Tile[];
  totalTiles: number;
  currentPlayerIndex: number;
  buildStep: BuildStep;
  raceStep: RaceStep;
  dieValue: number | null;
  pendingCard: Card | null;
  lastCard: Card | null;
  decks: Record<CharacterKind, Card[]>;
  discards: Record<CharacterKind, Card[]>;
  finishOrder: string[];
  log: LogEntry[];
  logSequence: number;
}
