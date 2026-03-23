export default function Header({ files, onDownloadAll, onClearAll }) {
  const doneFiles = files.filter((f) => f.status === 'done');
  const hasFiles = files.length > 0;

  return (
    <header className="app-header">
      <div className="header-brand">
        <span className="header-icon">🗜</span>
        <div>
          <h1 className="header-title">CompressIt</h1>
          <p className="header-subtitle">Compress images &amp; PDFs — 100% in your browser, no uploads</p>
        </div>
      </div>

      {hasFiles && (
        <div className="header-actions">
          {doneFiles.length > 1 && (
            <button className="btn btn-primary" onClick={onDownloadAll}>
              Download All ({doneFiles.length})
            </button>
          )}
          <button className="btn btn-ghost" onClick={onClearAll}>
            Clear All
          </button>
        </div>
      )}
    </header>
  );
}
