export default function QualitySlider({ quality, onChange }) {
  function getLabel() {
    if (quality >= 85) return { text: 'High Quality', color: '#22c55e' };
    if (quality >= 60) return { text: 'Balanced', color: '#f59e0b' };
    return { text: 'Max Compression', color: '#ef4444' };
  }

  const { text, color } = getLabel();

  return (
    <div className="quality-slider-section">
      <div className="quality-slider-header">
        <label className="quality-label" htmlFor="quality-range">
          Compression Quality
        </label>
        <div className="quality-value-badge" style={{ color }}>
          <span className="quality-number">{quality}</span>
          <span className="quality-level">{text}</span>
        </div>
      </div>

      <input
        id="quality-range"
        type="range"
        min="1"
        max="100"
        value={quality}
        onChange={(e) => onChange(Number(e.target.value))}
        className="quality-range"
        style={{ '--val': quality }}
      />

      <div className="quality-ticks">
        <span>Max Compression</span>
        <span>Balanced</span>
        <span>High Quality</span>
      </div>

      <p className="quality-note">
        PNG files use dimension scaling. For best results with PNGs, use WebP format.
        PDFs below quality 70 are rasterized (pages become images — text won't be selectable).
      </p>
    </div>
  );
}
