import type { Card, CharacterKind, TileKind } from './types';

export const PLAYER_COLORS = [
  { value: '#3478e5', name: 'Blue' },
  { value: '#e05252', name: 'Red' },
  { value: '#2f9e68', name: 'Green' },
  { value: '#ef8b3a', name: 'Orange' },
  { value: '#8b5cf6', name: 'Purple' },
  { value: '#d95c9a', name: 'Pink' },
];

export const TRACK_LENGTH_OPTIONS = [
  { value: 24, label: 'Short hunt', detail: '24 tiles' },
  { value: 36, label: 'Classic hunt', detail: '36 tiles' },
  { value: 48, label: 'Long hunt', detail: '48 tiles' },
];

export const FINISH_BONUSES = [5, 4, 3, 2] as const;

export const CHARACTER_KINDS: CharacterKind[] = [
  'bamse',
  'skalman',
  'lilleSkutt',
  'katt',
];

export const CHARACTER_DETAILS: Record<
  CharacterKind,
  { name: string; icon: string; color: string; pale: string }
> = {
  bamse: { name: 'Bamse', icon: '🐻', color: '#3478e5', pale: '#e8f1ff' },
  skalman: { name: 'Skalman', icon: '🐢', color: '#2f9e68', pale: '#e7f6ed' },
  lilleSkutt: { name: 'Lille Skutt', icon: '🐰', color: '#c68a16', pale: '#fff5d9' },
  katt: { name: 'Katten', icon: '🐱', color: '#45424a', pale: '#f0edf2' },
};

export const TILE_DETAILS: Record<
  TileKind,
  {
    label: string;
    shortLabel: string;
    icon: string;
    color: string;
    points: number;
    character: CharacterKind | null;
  }
> = {
  bamse: {
    label: 'Bamse tile',
    shortLabel: 'Bamse',
    icon: '🐻',
    color: '#3478e5',
    points: 0,
    character: 'bamse',
  },
  skalman: {
    label: 'Skalman tile',
    shortLabel: 'Skalman',
    icon: '🐢',
    color: '#2f9e68',
    points: 0,
    character: 'skalman',
  },
  lilleSkutt: {
    label: 'Lille Skutt tile',
    shortLabel: 'Skutt',
    icon: '🐰',
    color: '#c68a16',
    points: 0,
    character: 'lilleSkutt',
  },
  katt: {
    label: 'Katten tile',
    shortLabel: 'Katten',
    icon: '🐱',
    color: '#45424a',
    points: 0,
    character: 'katt',
  },
  bee: {
    label: 'Busy bee tile',
    shortLabel: 'Bee +1',
    icon: '🐝',
    color: '#d99a17',
    points: 1,
    character: null,
  },
  honey1: {
    label: 'Honey pot +1',
    shortLabel: 'Honey +1',
    icon: '🍯',
    color: '#d95c45',
    points: 1,
    character: null,
  },
  honey2: {
    label: 'Honey pot +2',
    shortLabel: 'Honey +2',
    icon: '🍯',
    color: '#d95c45',
    points: 2,
    character: null,
  },
  honey3: {
    label: 'Honey pot +3',
    shortLabel: 'Honey +3',
    icon: '🍯',
    color: '#d95c45',
    points: 3,
    character: null,
  },
  blank: {
    label: 'Blank tile',
    shortLabel: 'Blank',
    icon: '•',
    color: '#a98b32',
    points: 0,
    character: null,
  },
};

export const TILE_PATTERN: TileKind[] = [
  'bamse',
  'blank',
  'honey1',
  'skalman',
  'bamse',
  'katt',
  'honey2',
  'lilleSkutt',
  'blank',
  'bamse',
  'bee',
  'honey3',
  'skalman',
  'katt',
  'lilleSkutt',
  'honey1',
  'bamse',
  'blank',
];

type CardTemplate = Omit<Card, 'id' | 'character'>;

export const CARD_TEMPLATES: Record<CharacterKind, CardTemplate[]> = {
  bamse: [
    {
      title: 'Honey helper',
      description: 'Gain 2 victory points.',
      effect: { type: 'points', amount: 2 },
    },
    {
      title: 'Strong shortcut',
      description: 'Move forward 2 spaces. Do not draw another card.',
      effect: { type: 'move', amount: 2 },
    },
    {
      title: 'Power breakfast',
      description: 'Gain 1 victory point.',
      effect: { type: 'points', amount: 1 },
    },
    {
      title: 'One more try',
      description: 'Take an extra roll after this card.',
      effect: { type: 'extraTurn' },
    },
  ],
  skalman: [
    {
      title: 'Clever invention',
      description: 'Gain 3 victory points.',
      effect: { type: 'points', amount: 3 },
    },
    {
      title: 'Shortcut machine',
      description: 'Move forward 3 spaces. Do not draw another card.',
      effect: { type: 'move', amount: 3 },
    },
    {
      title: 'Back to the workshop',
      description: 'Move back 2 spaces. Do not draw another card.',
      effect: { type: 'move', amount: -2 },
    },
    {
      title: 'Brilliant insight',
      description: 'Take an extra roll after this card.',
      effect: { type: 'extraTurn' },
    },
  ],
  lilleSkutt: [
    {
      title: 'Lucky hop',
      description: 'Move forward 2 spaces. Do not draw another card.',
      effect: { type: 'move', amount: 2 },
    },
    {
      title: 'Garden gathering',
      description: 'Gain 2 victory points.',
      effect: { type: 'points', amount: 2 },
    },
    {
      title: 'Bunny bounce',
      description: 'Take an extra roll after this card.',
      effect: { type: 'extraTurn' },
    },
    {
      title: 'Wrong burrow',
      description: 'Move back 1 space. Do not draw another card.',
      effect: { type: 'move', amount: -1 },
    },
  ],
  katt: [
    {
      title: 'Cat nap',
      description: 'Miss your next turn.',
      effect: { type: 'skipTurn' },
    },
    {
      title: 'Sneaky detour',
      description: 'Move back 2 spaces. Do not draw another card.',
      effect: { type: 'move', amount: -2 },
    },
    {
      title: 'Curious cat',
      description: 'Swap places with the leader. If you are leading, gain 1 point.',
      effect: { type: 'swapWithLeader' },
    },
    {
      title: 'Spilled honey',
      description: 'Lose 1 victory point. Your total cannot go below 0.',
      effect: { type: 'points', amount: -1 },
    },
  ],
};
