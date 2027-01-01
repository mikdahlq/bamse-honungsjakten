import { useState } from 'react';
import type { FormEvent } from 'react';
import Brand from './Brand';
import { PLAYER_COLORS, TRACK_LENGTH_OPTIONS } from '../game/content';
import { validatePlayers } from '../game/engine';
import type { PlayerSetup } from '../game/types';

const DEFAULT_PLAYERS: PlayerSetup[] = [
  { id: 'player-1', name: 'Player 1', color: PLAYER_COLORS[0].value },
  { id: 'player-2', name: 'Player 2', color: PLAYER_COLORS[1].value },
  { id: 'player-3', name: 'Player 3', color: PLAYER_COLORS[2].value },
  { id: 'player-4', name: 'Player 4', color: PLAYER_COLORS[3].value },
];

interface SetupScreenProps {
  onStart: (players: PlayerSetup[], totalTiles: number) => void;
}

function SetupScreen({ onStart }: SetupScreenProps) {
  const [playerCount, setPlayerCount] = useState(2);
  const [players, setPlayers] = useState(DEFAULT_PLAYERS);
  const [totalTiles, setTotalTiles] = useState(36);
  const activePlayers = players.slice(0, playerCount);
  const validationError = validatePlayers(activePlayers);

  function updatePlayer(index: number, update: Partial<PlayerSetup>) {
    setPlayers((current) => current.map((player, playerIndex) => (
      playerIndex === index ? { ...player, ...update } : player
    )));
  }

  function changePlayerCount(count: number) {
    setPlayerCount(count);
    setPlayers((current) => {
      const usedColors = new Set<string>();
      return current.map((player) => {
        const color = usedColors.has(player.color)
          ? PLAYER_COLORS.find((option) => !usedColors.has(option.value))?.value ?? player.color
          : player.color;
        usedColors.add(color);
        return { ...player, color };
      });
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validationError) {
      onStart(activePlayers, totalTiles);
    }
  }

  return (
    <div className="setup-shell">
      <header className="setup-hero">
        <Brand />
        <span className="local-badge"><span aria-hidden="true">●</span> Local pass & play</span>
        <h1>Build the trail.<br /><em>Find the honey.</em></h1>
        <p>A puzzle-board adventure for 2–4 players. Share one device, take turns, and see who collects the most victory points.</p>
        <div className="hero-features" aria-label="Game features">
          <span>🎲 Dice-driven</span>
          <span>🧩 Buildable board</span>
          <span>🏆 2–4 players</span>
        </div>
      </header>

      <main className="setup-card">
        <form onSubmit={submit}>
          <section className="setup-section">
            <div className="section-title-row">
              <div>
                <span className="step-label">Step 1</span>
                <h2>Who’s joining the hunt?</h2>
              </div>
              <div className="player-count" aria-label="Number of players">
                {[2, 3, 4].map((count) => (
                  <button
                    key={count}
                    type="button"
                    className={playerCount === count ? 'selected' : ''}
                    aria-pressed={playerCount === count}
                    onClick={() => changePlayerCount(count)}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div className="player-setup-list">
              {activePlayers.map((player, index) => (
                <div className="player-setup-row" key={player.id} style={{ borderLeftColor: player.color }}>
                  <span className="setup-player-number" style={{ backgroundColor: player.color }}>{index + 1}</span>
                  <label className="name-field">
                    <span>Player name</span>
                    <input
                      value={player.name}
                      maxLength={18}
                      autoComplete="off"
                      onChange={(event) => updatePlayer(index, { name: event.target.value })}
                      placeholder={`Player ${index + 1}`}
                    />
                  </label>
                  <fieldset className="color-field">
                    <legend>Color</legend>
                    <div className="color-options">
                      {PLAYER_COLORS.map((color) => {
                        const usedByAnotherPlayer = activePlayers.some((other, otherIndex) => (
                          otherIndex !== index && other.color === color.value
                        ));
                        return (
                          <button
                            key={color.value}
                            type="button"
                            className={`color-swatch ${player.color === color.value ? 'selected' : ''}`}
                            style={{ backgroundColor: color.value }}
                            aria-label={`${color.name}${usedByAnotherPlayer ? ', already used' : ''}`}
                            aria-pressed={player.color === color.value}
                            title={color.name}
                            disabled={usedByAnotherPlayer}
                            onClick={() => updatePlayer(index, { color: color.value })}
                          >
                            {player.color === color.value && <span aria-hidden="true">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
              ))}
            </div>
          </section>

          <section className="setup-section track-setup">
            <div>
              <span className="step-label">Step 2</span>
              <h2>Choose your trail</h2>
            </div>
            <div className="track-options">
              {TRACK_LENGTH_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`track-option ${totalTiles === option.value ? 'selected' : ''}`}
                  aria-pressed={totalTiles === option.value}
                  onClick={() => setTotalTiles(option.value)}
                >
                  <span className="track-option-icon" aria-hidden="true">🧩</span>
                  <strong>{option.label}</strong>
                  <span>{option.detail}</span>
                  <span className="track-radio" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>

          <div className="setup-submit">
            <div aria-live="polite">
              {validationError ? <p className="validation-message">{validationError}</p> : <p>Everything is ready for the honey hunt.</p>}
            </div>
            <button className="button button-primary button-large" type="submit" disabled={Boolean(validationError)}>
              Start building <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>

        <details className="rules-details">
          <summary>How to play <span aria-hidden="true">+</span></summary>
          <div className="rules-grid">
            <div><span>1</span><h3>Build together</h3><p>Take turns rolling and placing that many tiles. Near the end, roll exactly the number of spaces remaining. The last tile earns 5 points.</p></div>
            <div><span>2</span><h3>Race for honey</h3><p>Move along the completed trail. Character tiles draw matching cards, while bee and honey tiles award bonus points.</p></div>
            <div><span>3</span><h3>Score the hunt</h3><p>Finishing earns 5, 4, 3, then 2 points. Once everyone finishes, the highest total score wins.</p></div>
          </div>
        </details>
      </main>
      <footer className="setup-footer">No accounts. No API. Just pass the device.</footer>
    </div>
  );
}

export default SetupScreen;
