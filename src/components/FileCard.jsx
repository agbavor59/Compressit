import { useState } from 'react';

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileIcon(mimeType) {
  if (mimeType === 'application/pdf') return '📄';
  if (mimeType === 'image/png') return '🖼';
  if (mimeType === 'image/webp') return '🌐';
  return '🖼'; // jpeg
}

function triggerDownload(blob, originalFileName) {
  const ext = originalFileName.split('.').pop().toLowerCase();
  const baseName = originalFileName.replace(/\.[^.]+$/, '');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${baseName}-compressed.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function copyImageToClipboard(blob) {
  try {
    const item = new ClipboardItem({ [blob.type]: blob });
    await navigator.clipboard.write([item]);
    return true;
  } catch {
    // Firefox only supports image/png; other types may fail silently
    return false;
  }
}

export default function FileCard({ entry, onRemove }) {
  const [copyState, setCopyState] = useState('idle'); // 'idle' | 'copied' | 'failed'

  const { id, file, originalSize, status, progress, compressedBlob, compressedSize, error } = entry;

  const savings = compressedSize != null
    ? ((originalSize - compressedSize) / originalSize) * 100
    : null;

  const isBigger = savings !== null && savings < 0;

  const canCopy =
    file.type !== 'application/pdf' &&
    typeof navigator.clipboard?.write === 'function' &&
    typeof window.ClipboardItem !== 'undefined';

  async function handleCopy() {
    if (!compressedBlob) return;
    setCopyState('copying');
    const success = await copyImageToClipboard(compressedBlob);
    if (success) {
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), 2000);
    } else {
      // Fallback: trigger download
      triggerDownload(compressedBlob, file.name);
      setCopyState('idle');
    }
  }

  function handleDownload() {
    if (compressedBlob) triggerDownload(compressedBlob, file.name);
  }

  return (
    <div className={`file-card ${status}`}>
      <div className="file-card-icon">{getFileIcon(file.type)}</div>

      <div className="file-card-body">
        <div className="file-card-name" title={file.name}>{file.name}</div>

        {status === 'idle' && (
          <div className="file-card-status muted">Waiting…</div>
        )}

        {status === 'compressing' && (
          <div className="file-card-progress-wrap">
            <div className="progress-track">
              {file.type === 'application/pdf' ? (
                <div className="progress-bar" style={{ width: `${progress}%` }} />
              ) : (
                <div className="progress-bar indeterminate" />
              )}
            </div>
            <span className="file-card-status muted">
              {file.type === 'application/pdf' ? `${progress}%` : 'Compressing…'}
            </span>
          </div>
        )}

        {status === 'done' && (
          <div className="file-card-result">
            <span className="size-original">{formatBytes(originalSize)}</span>
            <span className="size-arrow">→</span>
            <span className="size-compressed">{formatBytes(compressedSize)}</span>
            {savings !== null && (
              <span className={`savings-badge ${isBigger ? 'savings-worse' : 'savings-better'}`}>
                {isBigger
                  ? `+${Math.abs(savings).toFixed(1)}% larger`
                  : `↓ ${savings.toFixed(1)}% smaller`}
              </span>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="file-card-error">{error}</div>
        )}
      </div>

      <div className="file-card-actions">
        {status === 'done' && (
          <>
            <button className="btn btn-sm btn-primary" onClick={handleDownload} title="Download compressed file">
              Download
            </button>
            {canCopy && (
              <button
                className={`btn btn-sm btn-secondary ${copyState === 'copied' ? 'btn-success' : ''}`}
                onClick={handleCopy}
                disabled={copyState === 'copying'}
                title="Copy to clipboard"
              >
                {copyState === 'copied' ? 'Copied!' : 'Copy'}
              </button>
            )}
          </>
        )}
        <button
          className="btn btn-sm btn-ghost btn-icon"
          onClick={() => onRemove(id)}
          title="Remove file"
          aria-label="Remove file"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

// Export download helper so App.jsx can use it for "Download All"
export { triggerDownload };
