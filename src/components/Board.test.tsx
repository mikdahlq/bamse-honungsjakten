import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Board from './Board';
import { PLAYER_COLORS } from '../game/content';
import { createInitialGame, rollBuildingDice } from '../game/engine';
import type { GameState } from '../game/types';

function newGame(): GameState {
  return createInitialGame(
    Array.from({ length: 2 }, (_, index) => ({
      id: `player-${index + 1}`,
      name: `Player ${index + 1}`,
      color: PLAYER_COLORS[index].value,
    })),
    12,
    () => 0.25,
  );
}

function renderBoard(game: GameState, isRolling = false): string {
  return renderToStaticMarkup(
    <Board
      game={game}
      dieValue={isRolling ? 4 : game.dieValue}
      isRolling={isRolling}
      onRoll={() => undefined}
    />,
  );
}

describe('board roll controls', () => {
  it('makes the board the building roll target', () => {
    const html = renderBoard(newGame());
    expect(html).toContain('board-rollable');
    expect(html).toContain('role="button"');
    expect(html).toContain('Tap board to roll &amp; draw');
  });

  it('makes the board the race roll target', () => {
    const state = newGame();
    state.phase = 'racing';
    state.tiles = state.tileBag.splice(0, state.totalTiles);
    const html = renderBoard(state);
    expect(html).toContain('role="button"');
    expect(html).toContain('Tap board to roll &amp; move');
  });

  it('shows the exact-roll prompt for the final tiles', () => {
    const state = newGame();
    state.tiles = state.tileBag.splice(0, state.totalTiles - 2);
    expect(renderBoard(state)).toContain('Tap board · exact roll 2');
  });

  it('animates and disables the board while rolling', () => {
    const html = renderBoard(newGame(), true);
    expect(html).toContain('board-is-rolling');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('dice is-rolling');
    expect(html).toContain('Rolling…');
  });

  it('removes the roll target while drawn tiles wait for placement', () => {
    const state = rollBuildingDice(newGame(), 2);
    const html = renderBoard(state);
    expect(html).not.toContain('role="button"');
    expect(html).toContain('Choose a drawn tile below');
  });
});
