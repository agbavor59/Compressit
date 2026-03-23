import { useReducer, useEffect, useRef, useState } from 'react';
import Header from '../components/Header.jsx';
import Dropzone from '../components/Dropzone.jsx';
import QualitySlider from '../components/QualitySlider.jsx';
import FileCard, { triggerDownload } from '../components/FileCard.jsx';
import { compressImage } from '../utils/imageCompressor.js';
import { compressPdf } from '../utils/pdfCompressor.js';

const initialState = { files: [], quality: 80 };

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_FILES': {
      const existingKeys = new Set(state.files.map((f) => f.file.name + f.file.size));
      const newEntries = action.payload
        .filter((file) => !existingKeys.has(file.name + file.size))
        .map((file) => ({
          id: crypto.randomUUID(),
          file,
          originalSize: file.size,
          status: 'idle',
          progress: 0,
          compressedBlob: null,
          compressedSize: null,
          error: null,
        }));
      return { ...state, files: [...state.files, ...newEntries] };
    }
    case 'SET_QUALITY':     return { ...state, quality: action.payload };
    case 'RESET_TO_IDLE':   return { ...state, files: state.files.map((f) => f.status === 'done' ? { ...f, status: 'idle', progress: 0, compressedBlob: null, compressedSize: null, error: null } : f) };
    case 'SET_STATUS':      return { ...state, files: state.files.map((f) => f.id === action.payload.id ? { ...f, status: action.payload.status } : f) };
    case 'SET_PROGRESS':    return { ...state, files: state.files.map((f) => f.id === action.payload.id ? { ...f, progress: action.payload.progress } : f) };
    case 'SET_RESULT':      return { ...state, files: state.files.map((f) => f.id === action.payload.id ? { ...f, status: 'done', compressedBlob: action.payload.compressedBlob, compressedSize: action.payload.compressedSize } : f) };
    case 'SET_ERROR':       return { ...state, files: state.files.map((f) => f.id === action.payload.id ? { ...f, status: 'error', error: action.payload.error } : f) };
    case 'REMOVE_FILE':     return { ...state, files: state.files.filter((f) => f.id !== action.payload) };
    case 'CLEAR_ALL':       return { ...state, files: [] };
    default: return state;
  }
}

async function runCompression(entry, quality, dispatch) {
  dispatch({ type: 'SET_STATUS', payload: { id: entry.id, status: 'compressing' } });
  try {
    let blob;
    if (entry.file.type === 'application/pdf') {
      blob = await compressPdf(entry.file, quality, (pct) => {
        dispatch({ type: 'SET_PROGRESS', payload: { id: entry.id, progress: pct } });
      });
    } else {
      blob = await compressImage(entry.file, quality);
    }
    dispatch({ type: 'SET_RESULT', payload: { id: entry.id, compressedBlob: blob, compressedSize: blob.size } });
  } catch (err) {
    dispatch({ type: 'SET_ERROR', payload: { id: entry.id, error: err.message || 'Compression failed.' } });
  }
}

export default function Compressor() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const qualityTimerRef = useRef(null);
  const [displayQuality, setDisplayQuality] = useState(initialState.quality);

  useEffect(() => {
    state.files.filter((f) => f.status === 'idle').forEach((entry) => runCompression(entry, state.quality, dispatch));
  }, [state.files, state.quality]);

  function handleQualityChange(newQuality) {
    setDisplayQuality(newQuality);
    clearTimeout(qualityTimerRef.current);
    qualityTimerRef.current = setTimeout(() => {
      dispatch({ type: 'SET_QUALITY', payload: newQuality });
      dispatch({ type: 'RESET_TO_IDLE' });
    }, 400);
  }

  function handleDownloadAll() {
    state.files.filter((f) => f.status === 'done').forEach((entry, i) => {
      setTimeout(() => triggerDownload(entry.compressedBlob, entry.file.name), i * 80);
    });
  }

  const showPdfWarning = displayQuality < 70 && state.files.some((f) => f.file.type === 'application/pdf');

  return (
    <div className="app">
      <Header
        files={state.files}
        onDownloadAll={handleDownloadAll}
        onClearAll={() => dispatch({ type: 'CLEAR_ALL' })}
      />

      <main className="app-main">
        <Dropzone onFilesSelected={(files) => dispatch({ type: 'ADD_FILES', payload: files })} />
        <QualitySlider quality={displayQuality} onChange={handleQualityChange} />

        {showPdfWarning && (
          <div className="warning-banner">
            Quality below 70: PDFs will be rasterized — pages become images and text won't be selectable.
          </div>
        )}

        {state.files.length > 0 && (
          <section className="file-list">
            <div className="file-list-header">
              <span className="file-list-count">
                {state.files.length} file{state.files.length !== 1 ? 's' : ''}
              </span>
            </div>
            {state.files.map((entry) => (
              <FileCard key={entry.id} entry={entry} onRemove={(id) => dispatch({ type: 'REMOVE_FILE', payload: id })} />
            ))}
          </section>
        )}

        {state.files.length === 0 && (
          <div className="empty-state">
            <p>Drop some files above to get started.</p>
            <p className="muted">Your files never leave your device.</p>
          </div>
        )}
      </main>

      <footer className="app-footer">
        All compression happens locally in your browser — no files are uploaded anywhere.
      </footer>
    </div>
  );
}
