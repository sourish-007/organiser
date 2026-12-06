import { useState, useEffect, useRef } from 'react';
import { Save, RefreshCw, CheckCircle2, Eraser } from 'lucide-react';

const highlightColors = [
  { name: 'Yellow', color: '#fef08a' },
  { name: 'Green', color: '#bbf7d0' },
  { name: 'Blue', color: '#bfdbfe' },
  { name: 'Pink', color: '#fbcfe8' },
  { name: 'Purple', color: '#e9d5ff' },
  { name: 'Orange', color: '#fed7aa' },
  { name: 'Red', color: '#fecdd3' },
  { name: 'Teal', color: '#99f6e4' },
  { name: 'Cyan', color: '#a5f3fc' },
  { name: 'Lavender', color: '#c7d2fe' },
];

const NotesManager = ({ initialNotes, onSave, updatedAt }) => {
  const [notes, setNotes] = useState(initialNotes || '');
  const [status, setStatus] = useState('saved');
  const [toolbarPos, setToolbarPos] = useState(null);
  const isFirstMount = useRef(true);
  const saveTimeoutRef = useRef(null);
  const editorRef = useRef(null);

  useEffect(() => {
    setNotes(initialNotes || '');
    setStatus('saved');
    if (editorRef.current && document.activeElement !== editorRef.current) {
      editorRef.current.innerHTML = initialNotes || '';
    }
  }, [initialNotes]);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    if (notes === initialNotes) {
      setStatus('saved');
      return;
    }

    setStatus('typing');

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      setStatus('saving');
      try {
        await onSave(notes);
        setStatus('saved');
      } catch (err) {
        setStatus('error');
      }
    }, 1500);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [notes, onSave, initialNotes]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (status === 'typing' || status === 'saving') {
        e.preventDefault();
        e.returnValue = 'Unsaved changes detected.';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [status]);

  const handleManualSave = async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    setStatus('saving');
    try {
      await onSave(notes);
      setStatus('saved');
    } catch (err) {
      setStatus('error');
    }
  };

  const handleInput = () => {
    if (editorRef.current) {
      setNotes(editorRef.current.innerHTML);
    }
  };

  const handleTextSelection = () => {
    if (!window.matchMedia('(hover: hover)').matches) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.toString().trim()) {
      setToolbarPos(null);
      return;
    }

    const range = selection.getRangeAt(0);
    if (editorRef.current && !editorRef.current.contains(range.commonAncestorContainer)) {
      setToolbarPos(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    const parentRect = editorRef.current.parentElement.getBoundingClientRect();

    setToolbarPos({
      top: rect.top - parentRect.top - 48,
      left: rect.left - parentRect.left + rect.width / 2,
    });
  };

  const applyHighlight = (color) => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const range = selection.getRangeAt(0);
    const span = document.createElement('span');
    span.style.backgroundColor = color;
    span.style.color = '#000000';
    span.style.padding = '1px 3px';
    span.style.borderRadius = '3px';

    span.appendChild(range.extractContents());
    range.insertNode(span);

    selection.removeAllRanges();
    setToolbarPos(null);

    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      setNotes(html);
      onSave(html);
    }
  };

  const removeHighlight = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const range = selection.getRangeAt(0);
    const container = document.createElement('div');
    container.appendChild(range.extractContents());

    const textNode = document.createTextNode(container.textContent || container.innerText);
    range.insertNode(textNode);

    selection.removeAllRanges();
    setToolbarPos(null);

    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      setNotes(html);
      onSave(html);
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'typing':
        return (
          <span className="flex items-center gap-1.5 text-zinc-500">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
            Drafting...
          </span>
        );
      case 'saving':
        return (
          <span className="flex items-center gap-1.5 text-zinc-400">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            Saving changes...
          </span>
        );
      case 'saved':
        return (
          <span className="flex items-center gap-1.5 text-emerald-500">
            <CheckCircle2 className="h-3.5 w-3.5" />
            All changes saved
          </span>
        );
      case 'error':
        return (
          <span className="flex items-center gap-1.5 text-red-400">
            Save failed. Click save manually.
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 p-3 sm:p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Notes
        </h4>
        <div className="flex items-center gap-3 text-sm">
          {getStatusText()}
          {updatedAt && (
            <span className="text-zinc-500 dark:text-zinc-400">
              Last updated: {new Date(updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button
            onClick={handleManualSave}
            disabled={status === 'saved' || status === 'saving'}
            className="flex items-center gap-1.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 disabled:opacity-40 transition px-3 py-1.5 text-xs"
          >
            <Save className="h-4 w-4" />
            Save
          </button>
        </div>
      </div>

      <div className="relative">
        <style>{`
          .notes-editor:empty:before {
            content: attr(placeholder);
            color: #a1a1aa;
            cursor: text;
          }
          .dark .notes-editor:empty:before {
            color: #71717a;
          }
        `}</style>
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onMouseUp={handleTextSelection}
          onKeyUp={handleTextSelection}
          className="notes-editor w-full min-h-[350px] bg-transparent text-base text-zinc-800 dark:text-zinc-100 outline-none resize-y placeholder-zinc-400 dark:placeholder-zinc-500 font-mono leading-relaxed overflow-y-auto"
          placeholder="Write detailed notes here..."
        />

        {toolbarPos && (
          <div
            className="absolute z-50 flex items-center gap-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 p-1.5 rounded-lg shadow-xl"
            style={{
              top: `${toolbarPos.top}px`,
              left: `${toolbarPos.left}px`,
              transform: 'translateX(-50%)',
            }}
          >
            {highlightColors.map((hc) => (
              <button
                key={hc.name}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHighlight(hc.color)}
                className="h-5 w-5 rounded-full border border-zinc-300 dark:border-zinc-600 cursor-pointer hover:scale-110 transition-transform"
                style={{ backgroundColor: hc.color }}
                title={hc.name}
              />
            ))}
            <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-700 mx-1" />
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={removeHighlight}
              className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition"
              title="Clear Highlight"
            >
              <Eraser className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotesManager;
