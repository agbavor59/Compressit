import { useRef, useState } from 'react';

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const ACCEPTED_LABEL = 'PNG, JPG, WebP, PDF';

export default function Dropzone({ onFilesSelected }) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  function filterValid(fileList) {
    return Array.from(fileList).filter((f) => ACCEPTED_TYPES.has(f.type));
  }

  function handleDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e) {
    // Only clear if we've truly left the drop zone (not just moved to a child)
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragging(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const valid = filterValid(e.dataTransfer.files);
    if (valid.length) onFilesSelected(valid);
  }

  function handleInputChange(e) {
    const valid = filterValid(e.target.files);
    if (valid.length) onFilesSelected(valid);
    // Reset so the same file can be re-added after clearing
    e.target.value = '';
  }

  return (
    <div
      className={`dropzone${isDragging ? ' dragging' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
      aria-label="Drop files here or click to browse"
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={handleInputChange}
        style={{ display: 'none' }}
      />

      <div className="dropzone-icon">{isDragging ? '📂' : '📁'}</div>
      <p className="dropzone-title">
        {isDragging ? 'Release to compress' : 'Drop files here'}
      </p>
      <p className="dropzone-subtitle">
        or <span className="dropzone-link">click to browse</span>
      </p>
      <p className="dropzone-formats">{ACCEPTED_LABEL}</p>
    </div>
  );
}
