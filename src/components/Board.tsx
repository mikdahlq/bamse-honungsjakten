import type { CSSProperties, KeyboardEvent } from 'react';
import Dice from './Dice';
import { TILE_DETAILS } from '../game/content';
import { getEndPosition, getRemainingTiles } from '../game/engine';
import type { GameState, Player, TileKind } from '../game/types';

interface TileFaceProps {
  kind: TileKind;
}

export function TileFace({ kind }: TileFaceProps) {
  const details = TILE_DETAILS[kind];
  return (
    <span className="tile-face">
      <span className="tile-icon" style={{ color: details.color, backgroundColor: `${details.color}18` }} aria-hidden="true">
        {details.icon}
      </span>
      <span className="tile-label">{details.shortLabel}</span>
      {details.points > 0 && <span className="tile-points">+{details.points}</span>}
      {details.character && <span className="tile-card-mark" style={{ backgroundColor: details.color }}>CARD</span>}
    </span>
  );
}

interface PlayerTokensProps {
  players: Player[];
  currentPlayerId: string;
}

function PlayerTokens({ players, currentPlayerId }: PlayerTokensProps) {
  if (players.length === 0) {
    return null;
  }
  return (
    <span className="token-stack">
      {players.map((player) => (
        <span
          key={player.id}
          className={`player-token ${player.id === currentPlayerId ? 'current' : ''}`}
          style={{ backgroundColor: player.color }}
          title={player.name}
          aria-label={`${player.name} token`}
        >
          {player.name.charAt(0).toUpperCase()}
        </span>
      ))}
    </span>
  );
}

interface BoardProps {
  game: GameState;
  dieValue: number | null;
  isRolling: boolean;
  onRoll: () => void;
}

function Board({ game, dieValue, isRolling, onRoll }: BoardProps) {
  const currentPlayer = game.players[game.currentPlayerIndex];
  const remaining = getRemainingTiles(game);
  const endPosition = getEndPosition(game);
  const playersAt = (position: number) => game.players.filter((player) => player.position === position);
  const rollAvailable = (game.phase === 'building' && game.buildStep === 'roll')
    || (game.phase === 'racing' && game.raceStep === 'roll' && !game.pendingCard);
  const rollEnabled = rollAvailable && !isRolling;
  let rollLabel = 'Last roll';

  if (isRolling) {
    rollLabel = 'Rolling…';
  } else if (game.phase === 'building' && game.buildStep === 'roll') {
    rollLabel = remaining <= 6 ? `Tap board · exact roll ${remaining}` : 'Tap board to roll & draw';
  } else if (game.phase === 'racing' && game.raceStep === 'roll') {
    rollLabel = 'Tap board to roll & move';
  } else if (game.phase === 'building') {
    rollLabel = 'Choose a drawn tile below';
  } else if (game.phase === 'racing') {
    rollLabel = 'Resolve the card to continue';
  }

  function handleRollKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!rollEnabled || (event.key !== 'Enter' && event.key !== ' ')) {
      return;
    }
    event.preventDefault();
    onRoll();
  }

  return (
    <div
      className={`board-wrap ${rollAvailable ? 'board-rollable' : ''} ${isRolling ? 'board-is-rolling' : ''}`}
      onClick={rollEnabled ? onRoll : undefined}
      onKeyDown={handleRollKeyDown}
      role={rollAvailable ? 'button' : undefined}
      tabIndex={rollAvailable ? 0 : undefined}
      aria-disabled={rollAvailable ? !rollEnabled : undefined}
      aria-label={rollAvailable ? (isRolling ? 'Rolling dice' : `${rollLabel}. Activate to roll`) : undefined}
    >
      <div className="board-roll-control">
        <Dice value={dieValue} rolling={isRolling} />
        <span role="status">{rollLabel}</span>
      </div>
      <div className="board-grid" aria-label={game.phase === 'building' ? 'Track under construction' : 'Completed game track'}>
        {game.phase === 'building' ? (
          <>
            {game.tiles.map((tile, index) => (
              <div
                className={`tile-space puzzle-tile ${tile.kind === 'blank' ? 'blank-tile' : ''}`}
                key={tile.id}
                style={{ '--tile-accent': TILE_DETAILS[tile.kind].color } as CSSProperties}
                aria-label={`${TILE_DETAILS[tile.kind].label}, space ${index + 1}`}
              >
                <span className="space-number">{index + 1}</span>
                <TileFace kind={tile.kind} />
              </div>
            ))}
            {Array.from({ length: remaining }, (_, index) => (
              <div className="tile-space empty-tile" key={`empty-${index}`} aria-label={`Empty space ${game.tiles.length + index + 1}`}>
                <span>{game.tiles.length + index + 1}</span>
              </div>
            ))}
          </>
        ) : (
          <>
            <div className="tile-space start-tile" aria-label="Green start tile">
              <span className="start-symbol" aria-hidden="true">●</span>
              <strong>START</strong>
              <PlayerTokens players={playersAt(0)} currentPlayerId={currentPlayer.id} />
            </div>
            {game.tiles.map((tile, index) => {
              const position = index + 1;
              return (
                <div
                  className={`tile-space puzzle-tile ${tile.kind === 'blank' ? 'blank-tile' : ''}`}
                  key={tile.id}
                  style={{ '--tile-accent': TILE_DETAILS[tile.kind].color } as CSSProperties}
                  aria-label={`${TILE_DETAILS[tile.kind].label}, space ${position}`}
                >
                  <span className="space-number">{position}</span>
                  <TileFace kind={tile.kind} />
                  <PlayerTokens players={playersAt(position)} currentPlayerId={currentPlayer.id} />
                </div>
              );
            })}
            <div className="tile-space end-tile" aria-label="Red end tile">
              <span className="end-symbol" aria-hidden="true">⚑</span>
              <strong>END</strong>
              <PlayerTokens players={playersAt(endPosition)} currentPlayerId={currentPlayer.id} />
            </div>
          </>
        )}
      </div>
      <div className="board-legend" aria-label="Tile legend">
        <span><i className="legend-card">CARD</i> Character: draw a card</span>
        <span><i>🍯</i> Honey: bonus points</span>
        <span><i>🐝</i> Bee: +1 point</span>
      </div>
    </div>
  );
}

export default Board;
