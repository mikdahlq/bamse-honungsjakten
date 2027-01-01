interface BrandProps {
  compact?: boolean;
}

function Brand({ compact = false }: BrandProps) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`} aria-label="Bamse's Honungsjakten">
      <span className="brand-pot" aria-hidden="true">🍯</span>
      <span className="brand-type">
        <span>Bamse’s</span>
        <strong>Honungsjakten</strong>
      </span>
    </div>
  );
}

export default Brand;
