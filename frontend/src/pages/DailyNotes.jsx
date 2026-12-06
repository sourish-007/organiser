import { useState, useEffect, useContext } from 'react';
import { ToastContext } from '../context/ToastContext';
import api from '../services/api';
import {
  NotebookPen,
  Plus,
  Search,
  Calendar,
  Edit2,
  Trash2,
  Check,
  X,
} from 'lucide-react';

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toDateInputValue = (dateValue) => {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return getTodayDateString();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatFullDate = (dateValue) => {
  const date = new Date(dateValue);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatTime = (dateValue) => {
  const date = new Date(dateValue);
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const sortByDateDesc = (items) =>
  [...items].sort((a, b) => {
    const dateDiff = new Date(b.entryDate) - new Date(a.entryDate);
    if (dateDiff !== 0) return dateDiff;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

const DailyNotes = ({ navigationTrigger, clearNavigationTrigger }) => {
  const { showToast } = useContext(ToastContext);

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [entryDate, setEntryDate] = useState(getTodayDateString);
  const [notes, setNotes] = useState('');
  const [shortcomings, setShortcomings] = useState('');

  const [searchText, setSearchText] = useState('');
  const [searchDate, setSearchDate] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editingDate, setEditingDate] = useState('');
  const [editingNotes, setEditingNotes] = useState('');
  const [editingShortcomings, setEditingShortcomings] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (searchText.trim()) params.set('q', searchText.trim());
      if (searchDate) params.set('date', searchDate);
      const queryStr = params.toString();
      const url = queryStr ? `/daily-notes?${queryStr}` : '/daily-notes';

      api
        .get(url)
        .then(({ data }) => {
          if (active) setEntries(data);
        })
        .catch((err) => {
          if (active) {
            showToast(err.response?.data?.message || 'Failed to fetch daily notes', 'error');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchText, searchDate, showToast]);

  useEffect(() => {
    const dailyNoteId = navigationTrigger?.dailyNoteId;
    if (!dailyNoteId || loading) return;

    const timer = setTimeout(() => {
      const el = document.getElementById(`daily-note-node-${dailyNoteId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-2', 'ring-zinc-400', 'dark:ring-zinc-500');
        setTimeout(() => {
          el.classList.remove('ring-2', 'ring-zinc-400', 'dark:ring-zinc-500');
        }, 2000);
      }
      if (clearNavigationTrigger) {
        clearNavigationTrigger();
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [navigationTrigger, loading, entries, clearNavigationTrigger]);

  const handleCreateEntry = async (e) => {
    e.preventDefault();
    const cleanNotes = notes.trim();
    const cleanShortcomings = shortcomings.trim();

    if (!cleanNotes && !cleanShortcomings) {
      showToast('Please enter daily notes or shortcomings', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/daily-notes', {
        entryDate,
        notes: cleanNotes,
        shortcomings: cleanShortcomings,
      });

      const matchesDate = !searchDate || toDateInputValue(data.entryDate) === searchDate;
      const qLower = searchText.trim().toLowerCase();
      const matchesText =
        !qLower ||
        data.notes.toLowerCase().includes(qLower) ||
        data.shortcomings.toLowerCase().includes(qLower);

      if (matchesDate && matchesText) {
        setEntries((prev) => sortByDateDesc([data, ...prev]));
      }

      setNotes('');
      setShortcomings('');
      setEntryDate(getTodayDateString());
      showToast('Daily entry saved');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save entry', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (entry) => {
    setEditingId(entry._id);
    setEditingDate(toDateInputValue(entry.entryDate));
    setEditingNotes(entry.notes || '');
    setEditingShortcomings(entry.shortcomings || '');
  };

  const handleSaveEdit = async (id) => {
    if (!editingNotes.trim() && !editingShortcomings.trim()) {
      showToast('Daily notes and shortcomings cannot both be empty', 'error');
      return;
    }

    setSavingEdit(true);
    try {
      const { data } = await api.put(`/daily-notes/${id}`, {
        entryDate: editingDate,
        notes: editingNotes,
        shortcomings: editingShortcomings,
      });
      setEntries((prev) =>
        sortByDateDesc(prev.map((item) => (item._id === id ? data : item)))
      );
      setEditingId(null);
      showToast('Entry updated');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update entry', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!confirm('Are you sure you want to delete this entry?')) {
      return;
    }
    try {
      await api.delete(`/daily-notes/${id}`);
      setEntries((prev) => prev.filter((item) => item._id !== id));
      showToast('Entry deleted');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete entry', 'error');
    }
  };

  const hasFilters = Boolean(searchText.trim() || searchDate);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <NotebookPen className="h-6 w-6 text-zinc-500 dark:text-zinc-400" />
        <h1 className="text-xl font-bold text-zinc-800 dark:text-zinc-100">
          Daily Notes & Shortcomings
        </h1>
      </div>

      <form
        onSubmit={handleCreateEntry}
        className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 p-4 sm:p-5 space-y-4 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1 sm:w-52">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Date Stamp
            </label>
            <input
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-500 dark:focus:border-zinc-600"
            />
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            No character limit — write as much detail as you need.
          </p>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Daily Notes
          </label>
          <textarea
            rows={4}
            placeholder="Write your daily study notes, key insights, or reflections..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-zinc-500 dark:focus:border-zinc-600 resize-y leading-relaxed"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Shortcomings / Areas to Improve
          </label>
          <textarea
            rows={3}
            placeholder="Note any gaps, mistakes, or shortcomings noticed today..."
            value={shortcomings}
            onChange={(e) => setShortcomings(e.target.value)}
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-zinc-500 dark:focus:border-zinc-600 resize-y leading-relaxed"
          />
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center justify-center gap-1.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 transition disabled:opacity-50"
          >
            <Plus className="h-5 w-5" />
            <span>{submitting ? 'Saving...' : 'Save Entry'}</span>
          </button>
        </div>
      </form>

      <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/50 p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="flex-1 flex items-center rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 focus-within:border-zinc-500 dark:focus-within:border-zinc-600">
          <Search className="h-4 w-4 text-zinc-400 dark:text-zinc-500 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search by text in notes or shortcomings..."
            value={searchText}
            onChange={(e) => {
              setLoading(true);
              setSearchText(e.target.value);
            }}
            className="ml-2 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 outline-none w-full"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setSearchText('');
              }}
              className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              title="Clear text search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={searchDate}
            onChange={(e) => {
              setLoading(true);
              setSearchDate(e.target.value);
            }}
            className="bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-500 dark:focus:border-zinc-600"
            title="Filter by date"
          />
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setSearchText('');
                setSearchDate('');
              }}
              className="rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 px-3 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-300 transition whitespace-nowrap"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {loading && entries.length === 0 ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="h-32 w-full animate-pulse rounded-lg bg-zinc-200/40 dark:bg-zinc-800/60"
            />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg p-6">
          <NotebookPen className="h-12 w-12 text-zinc-400 dark:text-zinc-500 mb-3" />
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {hasFilters
              ? 'No entries match your date or text search.'
              : 'No daily notes or shortcomings yet. Add your first entry above.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => {
            const isEditing = editingId === entry._id;

            return (
              <div
                key={entry._id}
                id={`daily-note-node-${entry._id}`}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 p-4 sm:p-5 shadow-sm space-y-4 transition"
              >
                {isEditing ? (
                  <div className="space-y-4">
                    <div className="space-y-1 sm:w-52">
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Date Stamp
                      </label>
                      <input
                        type="date"
                        value={editingDate}
                        onChange={(e) => setEditingDate(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Daily Notes
                      </label>
                      <textarea
                        rows={5}
                        value={editingNotes}
                        onChange={(e) => setEditingNotes(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none resize-y leading-relaxed"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Shortcomings / Areas to Improve
                      </label>
                      <textarea
                        rows={4}
                        value={editingShortcomings}
                        onChange={(e) => setEditingShortcomings(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none resize-y leading-relaxed"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={() => handleSaveEdit(entry._id)}
                        className="flex items-center gap-1 rounded bg-zinc-800 dark:bg-zinc-100 hover:bg-zinc-700 dark:hover:bg-zinc-200 px-3 py-1.5 text-xs text-zinc-100 dark:text-zinc-900 font-bold disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                        <span>{savingEdit ? 'Saving...' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 px-3 py-1.5 text-xs text-zinc-600 dark:text-zinc-300"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3 border-b border-zinc-100 dark:border-zinc-700/70 pb-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 dark:bg-zinc-700 px-3 py-1 text-xs font-bold text-zinc-800 dark:text-zinc-100">
                          <Calendar className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-300" />
                          {formatFullDate(entry.entryDate)}
                        </span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          Logged {formatTime(entry.createdAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(entry)}
                          className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 transition"
                          title="Edit Entry"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry._id)}
                          className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition"
                          title="Delete Entry"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {entry.notes && (
                      <div className="space-y-1.5">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Daily Notes
                        </h4>
                        <p className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words leading-relaxed">
                          {entry.notes}
                        </p>
                      </div>
                    )}

                    {entry.shortcomings && (
                      <div className="space-y-1.5 rounded-md border border-red-200/70 dark:border-red-900/40 bg-red-50/40 dark:bg-red-950/20 p-3">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
                          Shortcomings
                        </h4>
                        <p className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words leading-relaxed">
                          {entry.shortcomings}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DailyNotes;
