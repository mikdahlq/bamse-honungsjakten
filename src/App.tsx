import { useState } from 'react';
import GameScreen from './components/GameScreen';
import SetupScreen from './components/SetupScreen';
import { createInitialGame } from './game/engine';
import type { GameState, PlayerSetup } from './game/types';

function App() {
  const [game, setGame] = useState<GameState | null>(null);

  function startGame(players: PlayerSetup[], totalTiles: number) {
    setGame(createInitialGame(players, totalTiles));
  }

  if (!game) {
    return <SetupScreen onStart={startGame} />;
  }

  return (
    <GameScreen
      game={game}
      onChange={setGame}
      onExit={() => setGame(null)}
      onRematch={() => setGame(createInitialGame(game.players, game.totalTiles))}
    />
  );
}

export default App;
