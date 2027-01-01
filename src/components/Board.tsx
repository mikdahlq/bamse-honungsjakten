import type { CSSProperties } from 'react';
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
}

function Board({ game }: BoardProps) {
  const currentPlayer = game.players[game.currentPlayerIndex];
  const remaining = getRemainingTiles(game);
  const endPosition = getEndPosition(game);
  const playersAt = (position: number) => game.players.filter((player) => player.position === position);

  return (
    <div className="board-wrap">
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
