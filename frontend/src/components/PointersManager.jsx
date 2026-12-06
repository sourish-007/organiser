import { useState, useRef } from 'react';
import { Plus, Trash, Edit2, Check, ArrowUp, ArrowDown, X, Eraser } from 'lucide-react';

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

const PointersManager = ({ title, pointers, onSave }) => {
  const [newPointer, setNewPointer] = useState('');
  const [editingIndex, setEditingIndex] = useState(-1);
  const [editingText, setEditingText] = useState('');
  const [toolbarPos, setToolbarPos] = useState(null);
  const [selectedPointerIndex, setSelectedPointerIndex] = useState(-1);
  const listRef = useRef(null);

  const handleAdd = () => {
    if (!newPointer.trim()) return;
    const updated = [...pointers, newPointer.trim()];
    onSave(updated);
    setNewPointer('');
  };

  const handleKeyPress = (e, action) => {
    if (e.key === 'Enter') {
      action();
    }
  };

  const handleStartEdit = (index, text) => {
    setEditingIndex(index);
    const plainText = text.replace(/<[^>]*>/g, '');
    setEditingText(plainText);
  };

  const handleSaveEdit = (index) => {
    if (!editingText.trim()) return;
    const updated = [...pointers];
    updated[index] = editingText.trim();
    onSave(updated);
    setEditingIndex(-1);
    setEditingText('');
  };

  const handleDelete = (index) => {
    const updated = pointers.filter((_, i) => i !== index);
    onSave(updated);
  };

  const handleMoveUp = (index) => {
    if (index === 0) return;
    const updated = [...pointers];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    onSave(updated);
  };

  const handleMoveDown = (index) => {
    if (index === pointers.length - 1) return;
    const updated = [...pointers];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    onSave(updated);
  };

  const handleTextSelection = (index, event) => {
    if (!window.matchMedia('(hover: hover)').matches) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.toString().trim()) {
      setToolbarPos(null);
      setSelectedPointerIndex(-1);
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    if (listRef.current) {
      const parentRect = listRef.current.getBoundingClientRect();
      setToolbarPos({
        top: rect.top - parentRect.top - 40,
        left: rect.left - parentRect.left + rect.width / 2,
      });
      setSelectedPointerIndex(index);
    }
  };

  const applyHighlight = (color) => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selectedPointerIndex === -1) return;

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

    const pointerNode = document.getElementById(`pointer-text-${selectedPointerIndex}`);
    if (pointerNode) {
      const updatedHtml = pointerNode.innerHTML;
      const updated = [...pointers];
      updated[selectedPointerIndex] = updatedHtml;
      onSave(updated);
    }
    setSelectedPointerIndex(-1);
  };

  const removeHighlight = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selectedPointerIndex === -1) return;

    const range = selection.getRangeAt(0);
    const container = document.createElement('div');
    container.appendChild(range.extractContents());

    const textNode = document.createTextNode(container.textContent || container.innerText);
    range.insertNode(textNode);

    selection.removeAllRanges();
    setToolbarPos(null);

    const pointerNode = document.getElementById(`pointer-text-${selectedPointerIndex}`);
    if (pointerNode) {
      const updatedHtml = pointerNode.innerHTML;
      const updated = [...pointers];
      updated[selectedPointerIndex] = updatedHtml;
      onSave(updated);
    }
    setSelectedPointerIndex(-1);
  };

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 p-3 sm:p-5 shadow-sm">
      <h4 className="text-sm font-bold uppercase tracking-wider text-zinc-550 dark:text-zinc-400">
        {title}
      </h4>

      <div ref={listRef} className="relative space-y-1.5">
        {pointers.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 italic py-2">No pointers added yet.</p>
        ) : (
          pointers.map((pointer, index) => (
            <div
              key={index}
              className="group flex items-start gap-2.5 rounded px-2.5 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition"
            >
              <span className="text-zinc-400 dark:text-zinc-500 select-none mt-0.5">•</span>
              <div className="flex-1 text-sm text-zinc-800 dark:text-zinc-200 break-words leading-relaxed">
                {editingIndex === index ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      onKeyDown={(e) => handleKeyPress(e, () => handleSaveEdit(index))}
                      className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-2.5 py-1 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-500"
                      autoFocus
                    />
                    <button
                      onClick={() => handleSaveEdit(index)}
                      className="text-emerald-600 dark:text-emerald-450 hover:text-emerald-500 p-0.5"
                    >
                      <Check className="h-4.5 w-4.5" />
                    </button>
                    <button
                      onClick={() => setEditingIndex(-1)}
                      className="text-zinc-405 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 p-0.5"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>
                ) : (
                  <span
                    id={`pointer-text-${index}`}
                    onMouseUp={(e) => handleTextSelection(index, e)}
                    onKeyUp={(e) => handleTextSelection(index, e)}
                    dangerouslySetInnerHTML={{ __html: pointer }}
                  />
                )}
              </div>

              {editingIndex !== index && (
                <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition duration-150">
                  <button
                    onClick={() => handleStartEdit(index, pointer)}
                    className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                    title="Edit"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleMoveUp(index)}
                    disabled={index === 0}
                    className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleMoveDown(index)}
                    disabled={index === pointers.length - 1}
                    className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(index)}
                    className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-red-650 dark:hover:text-red-400"
                    title="Delete"
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}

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

      <div className="flex gap-2.5 pt-3 border-t border-zinc-200 dark:border-zinc-800">
        <input
          type="text"
          placeholder="Add a pointer..."
          value={newPointer}
          onChange={(e) => setNewPointer(e.target.value)}
          onKeyDown={(e) => handleKeyPress(e, handleAdd)}
          className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-zinc-400 dark:focus:border-zinc-600"
        />
        <button
          onClick={handleAdd}
          className="flex items-center justify-center rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-4 py-2 text-zinc-700 dark:text-zinc-300 transition"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default PointersManager;
