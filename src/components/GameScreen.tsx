import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Board, { TileFace } from './Board';
import Brand from './Brand';
import { CHARACTER_DETAILS } from '../game/content';
import {
  getCurrentPlayer,
  getEndPosition,
  getRemainingTiles,
  getTotalPoints,
  getWinners,
  placeDrawnTile,
  resolvePendingCard,
  rollBuildingDice,
  rollDie,
  rollRaceDice,
} from '../game/engine';
import type { Card, GameState, Player } from '../game/types';

interface GameScreenProps {
  game: GameState;
  onChange: (game: GameState) => void;
  onExit: () => void;
  onRematch: () => void;
}

function positionLabel(game: GameState, player: Player): string {
  if (game.phase === 'building') {
    return 'Building the trail';
  }
  if (player.finished && player.finishPosition) {
    return `Finished #${player.finishPosition}`;
  }
  if (player.position === 0) {
    return 'At the start';
  }
  if (player.position === getEndPosition(game)) {
    return 'At the end';
  }
  return `Space ${player.position} of ${game.totalTiles}`;
}

interface ScoreboardProps {
  game: GameState;
}

function Scoreboard({ game }: ScoreboardProps) {
  const currentPlayer = getCurrentPlayer(game);
  return (
    <section className="panel scoreboard">
      <div className="panel-heading">
        <h2>Players</h2>
        <span>Victory points</span>
      </div>
      <div className="score-list">
        {game.players.map((player) => (
          <div
            className={`score-row ${player.id === currentPlayer.id && game.phase !== 'finished' ? 'active' : ''} ${player.finished ? 'finished' : ''}`}
            key={player.id}
            style={{ '--player-color': player.color } as CSSProperties}
          >
            <span className="score-token" style={{ backgroundColor: player.color }}>{player.name.charAt(0).toUpperCase()}</span>
            <div className="score-player-copy">
              <strong>{player.name}</strong>
              <span>{positionLabel(game, player)}</span>
              {player.skipTurns > 0 && <small>😴 Misses {player.skipTurns} turn{player.skipTurns === 1 ? '' : 's'}</small>}
            </div>
            <div className="score-value">
              <strong>{getTotalPoints(player)}</strong>
              <span>VP</span>
            </div>
            {player.id === currentPlayer.id && game.phase !== 'finished' && <span className="playing-dot" title="Current player" />}
          </div>
        ))}
      </div>
    </section>
  );
}

interface GameLogProps {
  game: GameState;
}

function GameLog({ game }: GameLogProps) {
  const entries = [...game.log].reverse().slice(0, 9);
  return (
    <section className="panel log-panel">
      <div className="panel-heading"><h2>Hunt log</h2><span>Latest first</span></div>
      <ol className="log-list">
        {entries.map((entry) => {
          const player = game.players.find((candidate) => candidate.id === entry.playerId);
          return (
            <li key={entry.id}>
              <span className="log-dot" style={{ backgroundColor: player?.color ?? '#d7c9a5' }} />
              <p>{entry.message}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

interface CardModalProps {
  card: Card;
  onResolve: () => void;
}

function CardModal({ card, onResolve }: CardModalProps) {
  const details = CHARACTER_DETAILS[card.character];
  return (
    <div className="card-overlay">
      <section
        className="card-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-title"
        style={{ '--card-color': details.color, '--card-pale': details.pale } as CSSProperties}
      >
        <div className="character-card">
          <span className="card-kicker">{details.name} card</span>
          <div className="card-character-icon" aria-hidden="true">{details.icon}</div>
          <h2 id="card-title">{card.title}</h2>
          <p>{card.description}</p>
          <span className="card-honey" aria-hidden="true">🍯</span>
        </div>
        <button className="button button-primary button-large" autoFocus onClick={onResolve}>Follow instructions</button>
        <p className="card-hint">Card movement never draws another card.</p>
      </section>
    </div>
  );
}

interface FinishViewProps {
  game: GameState;
  onRematch: () => void;
  onExit: () => void;
}

function FinishView({ game, onRematch, onExit }: FinishViewProps) {
  const winners = getWinners(game.players);
  const rankedPlayers = [...game.players].sort((a, b) => (
    getTotalPoints(b) - getTotalPoints(a)
    || (a.finishPosition ?? 99) - (b.finishPosition ?? 99)
  ));
  const title = winners.length === 1 ? `${winners[0].name} wins!` : 'It’s a honey tie!';
  const subtitle = winners.length === 1
    ? `${getTotalPoints(winners[0])} victory points and the sweetest haul of all.`
    : `${winners.map((player) => player.name).join(' and ')} share the top score with ${getTotalPoints(winners[0])} points.`;

  return (
    <main className="finish-screen">
      <section className="winner-card">
        <div className="winner-honey" aria-hidden="true">🍯</div>
        <span className="eyebrow">Hunt complete</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
        <div className="finish-order" aria-label="Finishing order">
          {game.finishOrder.map((playerId, index) => {
            const player = game.players.find((candidate) => candidate.id === playerId)!;
            return <span key={playerId} style={{ backgroundColor: player.color }}>{index + 1}. {player.name}</span>;
          })}
        </div>
      </section>

      <section className="panel final-scores">
        <div className="panel-heading"><h2>Final scores</h2><span>All players finished</span></div>
        <div className="final-score-list">
          {rankedPlayers.map((player) => {
            const rank = 1 + game.players.filter((other) => getTotalPoints(other) > getTotalPoints(player)).length;
            return (
              <div className="final-score-row" key={player.id} style={{ '--player-color': player.color } as CSSProperties}>
                <span className="final-rank">#{rank}</span>
                <span className="score-token" style={{ backgroundColor: player.color }}>{player.name.charAt(0).toUpperCase()}</span>
                <div className="final-player-name"><strong>{player.name}</strong><span>Finished #{player.finishPosition}</span></div>
                <div className="score-breakdown" aria-label={`${player.name} score breakdown`}>
                  <span>Build <strong>{player.score.construction}</strong></span>
                  <span>Tiles <strong>{player.score.tiles}</strong></span>
                  <span>Cards <strong>{player.score.cards}</strong></span>
                  <span>Finish <strong>{player.score.finish}</strong></span>
                </div>
                <div className="final-total"><strong>{getTotalPoints(player)}</strong><span>VP</span></div>
              </div>
            );
          })}
        </div>
      </section>
      <div className="finish-actions">
        <button className="button button-primary button-large" onClick={onRematch}>Play again <span aria-hidden="true">↻</span></button>
        <button className="button button-secondary button-large" onClick={onExit}>Change players</button>
      </div>
    </main>
  );
}

function GameScreen({ game, onChange, onExit, onRematch }: GameScreenProps) {
  const currentPlayer = getCurrentPlayer(game);
  const remaining = getRemainingTiles(game);
  const endPosition = getEndPosition(game);
  const [displayedDie, setDisplayedDie] = useState(game.dieValue);
  const [isRolling, setIsRolling] = useState(false);
  const rollIntervalRef = useRef<number | null>(null);
  const rollTimeoutRef = useRef<number | null>(null);
  const rollingRef = useRef(false);
  const canRoll = game.phase === 'building'
    ? game.buildStep === 'roll'
    : game.phase === 'racing' && game.raceStep === 'roll' && !game.pendingCard;

  useEffect(() => {
    if (!rollingRef.current) {
      setDisplayedDie(game.dieValue);
    }
  }, [game.dieValue]);

  useEffect(() => () => {
    if (rollIntervalRef.current !== null) {
      window.clearInterval(rollIntervalRef.current);
    }
    if (rollTimeoutRef.current !== null) {
      window.clearTimeout(rollTimeoutRef.current);
    }
  }, []);

  function rollOnBoard() {
    if (!canRoll || rollingRef.current) {
      return;
    }

    rollingRef.current = true;
    setIsRolling(true);
    const result = rollDie();
    const rollingGame = game;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setDisplayedDie(rollDie());

    if (!reduceMotion) {
      rollIntervalRef.current = window.setInterval(() => {
        setDisplayedDie(rollDie());
      }, 90);
    }

    rollTimeoutRef.current = window.setTimeout(() => {
      if (rollIntervalRef.current !== null) {
        window.clearInterval(rollIntervalRef.current);
        rollIntervalRef.current = null;
      }
      rollTimeoutRef.current = null;
      rollingRef.current = false;
      setDisplayedDie(result);
      setIsRolling(false);
      onChange(rollingGame.phase === 'building'
        ? rollBuildingDice(rollingGame, result)
        : rollRaceDice(rollingGame, result));
    }, reduceMotion ? 0 : 700);
  }

  function confirmExit() {
    if (window.confirm('Start over with a new setup? The current game will be lost.')) {
      onExit();
    }
  }

  function buildingInstruction(): string {
    if (game.buildStep === 'place') {
      return `${game.drawnTiles.length} drawn ${game.drawnTiles.length === 1 ? 'tile is' : 'tiles are'} waiting. Choose any tile to place it on the next space.`;
    }
    if (remaining <= 6) {
      return `Tap the board to roll exactly ${remaining} and place the final ${remaining === 1 ? 'tile' : 'tiles'} for 5 bonus points.`;
    }
    return 'Tap the board to roll, draw that many tiles, then place them one at a time.';
  }

  function racingInstruction(): string {
    if (game.raceStep === 'card' && game.pendingCard) {
      return `${currentPlayer.name} drew “${game.pendingCard.title}”. Follow the card to continue.`;
    }
    return 'Tap the board to roll and move along the trail. Reach or pass the red end tile to finish.';
  }

  const phaseLabel = game.phase === 'building' ? 'Phase 1 · Build' : game.phase === 'racing' ? 'Phase 2 · Race' : 'Results';
  const progress = game.phase === 'building'
    ? (game.tiles.length / game.totalTiles) * 100
    : (currentPlayer.position / endPosition) * 100;

  return (
    <div className="game-shell">
      <header className="game-header">
        <Brand compact />
        <div className="header-actions">
          <span className={`phase-pill ${game.phase}`}>{phaseLabel}</span>
          <button className="button button-ghost" onClick={confirmExit}>New game</button>
        </div>
      </header>

      {game.phase === 'finished' ? (
        <FinishView game={game} onRematch={onRematch} onExit={onExit} />
      ) : (
        <main className="game-main">
          <section className="turn-banner" style={{ '--player-color': currentPlayer.color } as CSSProperties}>
            <div className="turn-player-token" style={{ backgroundColor: currentPlayer.color }}>{currentPlayer.name.charAt(0).toUpperCase()}</div>
            <div className="turn-copy">
              <span className="eyebrow">{game.phase === 'building' ? 'Track construction' : 'The honey hunt'}</span>
              <h1>{currentPlayer.name}’s turn</h1>
              <p>{game.phase === 'building' ? buildingInstruction() : racingInstruction()}</p>
            </div>
          </section>

          <div className="game-layout">
            <div className="board-column">
              <section className="panel board-panel">
                <div className="panel-heading board-heading">
                  <div><h2>{game.phase === 'building' ? 'Build the puzzle trail' : 'The honey trail'}</h2><p>{game.phase === 'building' ? 'Place tiles in any order from your draw.' : 'Green start → yellow trail → red end'}</p></div>
                  <strong>{game.phase === 'building' ? `${game.tiles.length} / ${game.totalTiles} tiles` : `Space ${currentPlayer.position} / ${endPosition}`}</strong>
                </div>
                <div className="progress-track" aria-label={`Game progress ${Math.round(progress)} percent`}><span style={{ width: `${progress}%` }} /></div>
                <Board game={game} dieValue={displayedDie} isRolling={isRolling} onRoll={rollOnBoard} />
              </section>

              {game.phase === 'building' && game.buildStep === 'place' && (
                <section className="action-panel draw-panel">
                  <div className="draw-copy"><strong>Your drawn tiles</strong><p>Pick a tile to add it to the next open space.</p></div>
                  <div className="drawn-tiles">
                    {game.drawnTiles.map((tile) => (
                      <button className="drawn-tile puzzle-tile" key={tile.id} onClick={() => onChange(placeDrawnTile(game, tile.id))} aria-label={`Place ${tile.kind} tile`}>
                        <TileFace kind={tile.kind} />
                        <span className="place-label">Place +</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <aside className="game-sidebar">
              <Scoreboard game={game} />
              <GameLog game={game} />
              <details className="rules-details game-rules">
                <summary>Quick rules <span aria-hidden="true">+</span></summary>
                <ul>
                  <li>Last construction tile: +5 VP</li>
                  <li>Finish bonuses: 5, 4, 3, 2 VP</li>
                  <li>Card movement does not chain</li>
                  <li>Highest total when all finish wins</li>
                </ul>
              </details>
            </aside>
          </div>
        </main>
      )}

      {game.pendingCard && <CardModal card={game.pendingCard} onResolve={() => onChange(resolvePendingCard(game))} />}
    </div>
  );
}

export default GameScreen;
