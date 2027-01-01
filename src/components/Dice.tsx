const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

interface DiceProps {
  value: number | null;
  rolling?: boolean;
}

function Dice({ value, rolling = false }: DiceProps) {
  const diceClass = rolling ? 'dice is-rolling' : 'dice';
  if (value === null) {
    return <div className={`${diceClass} dice-empty`} role="img" aria-label={rolling ? 'Rolling die' : 'Die not rolled yet'}>?</div>;
  }
  const pips = PIP_LAYOUTS[value];
  return (
    <div className={diceClass} role="img" aria-label={rolling ? 'Rolling die' : `Die showing ${value}`}>
      {Array.from({ length: 9 }, (_, index) => (
        <span key={index} className={pips.includes(index) ? 'pip' : ''} />
      ))}
    </div>
  );
}

export default Dice;
