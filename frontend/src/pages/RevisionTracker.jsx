import { useState, useEffect, useContext } from 'react';
import { ToastContext } from '../context/ToastContext';
import api from '../services/api';
import { Plus, Trash2, Check, RotateCcw, Calendar } from 'lucide-react';

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatShortDate = (dateValue) => {
  const date = new Date(dateValue);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
};

const formatFullDate = (dateValue) => {
  const date = new Date(dateValue);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const isPastDay = (dateValue) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateValue);
  target.setHours(0, 0, 0, 0);
  return target < today;
};

const RevisionTracker = () => {
  const { showToast } = useContext(ToastContext);

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [togglingKey, setTogglingKey] = useState(null);

  const [subject, setSubject] = useState('');
  const [topicsInput, setTopicsInput] = useState('');
  const [studyDate, setStudyDate] = useState(getTodayDateString);

  useEffect(() => {
    let active = true;
    api
      .get('/revisions')
      .then(({ data }) => {
        if (active) setLogs(data);
      })
      .catch((err) => {
        if (active) {
          showToast(err.response?.data?.message || 'Failed to fetch study logs', 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  const handleCreateLog = async (e) => {
    e.preventDefault();
    const trimmedSubject = subject.trim();
    const parsedTopics = topicsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (!trimmedSubject) {
      showToast('Subject is required', 'error');
      return;
    }
    if (parsedTopics.length === 0) {
      showToast('Please enter at least one topic', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/revisions', {
        subject: trimmedSubject,
        topics: topicsInput,
        studyDate,
      });
      setLogs((prev) =>
        [data, ...prev].sort((a, b) => new Date(b.studyDate) - new Date(a.studyDate))
      );
      setSubject('');
      setTopicsInput('');
      setStudyDate(getTodayDateString());
      showToast('Study log added');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add study log', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSlot = async (logId, slot, currentCompleted) => {
    const key = `${logId}-${slot}`;
    setTogglingKey(key);
    try {
      const { data } = await api.patch(`/revisions/${logId}/revisions/${slot}`, {
        completed: !currentCompleted,
      });
      setLogs((prev) => prev.map((item) => (item._id === logId ? data : item)));
      showToast(!currentCompleted ? `Marked D${slot} as revised` : `Unmarked D${slot}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update revision slot', 'error');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleDeleteLog = async (logId) => {
    if (!confirm('Are you sure you want to delete this study log?')) {
      return;
    }
    try {
      await api.delete(`/revisions/${logId}`);
      setLogs((prev) => prev.filter((item) => item._id !== logId));
      showToast('Study log deleted');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete study log', 'error');
    }
  };

  const todayMax = getTodayDateString();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <RotateCcw className="h-6 w-6 text-zinc-500 dark:text-zinc-400" />
        <h1 className="text-xl font-bold text-zinc-800 dark:text-zinc-100">Revision Tracker</h1>
      </div>

      <form
        onSubmit={handleCreateLog}
        className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 p-4 sm:p-5 space-y-4 shadow-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Subject
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Modern History"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-zinc-500 dark:focus:border-zinc-600"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Study Date
            </label>
            <input
              type="date"
              required
              max={todayMax}
              value={studyDate}
              onChange={(e) => setStudyDate(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-zinc-500 dark:focus:border-zinc-600"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Topics Studied
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Mughal Empire, Revolt of 1857, Simon Commission"
            value={topicsInput}
            onChange={(e) => setTopicsInput(e.target.value)}
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none placeholder-zinc-400 dark:placeholder-zinc-500 focus:border-zinc-500 dark:focus:border-zinc-600"
          />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Separate multiple topics with commas.
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center justify-center gap-1.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 transition disabled:opacity-50"
          >
            <Plus className="h-5 w-5" />
            <span>{submitting ? 'Adding...' : 'Add Study Log'}</span>
          </button>
        </div>
      </form>

      {loading && logs.length === 0 ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="h-32 w-full animate-pulse rounded-lg bg-zinc-200/40 dark:bg-zinc-800/60"
            />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg p-6">
          <RotateCcw className="h-12 w-12 text-zinc-400 dark:text-zinc-500 mb-3" />
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No study logs yet. Add what you studied today.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {logs.map((log) => (
            <div
              key={log._id}
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 p-4 sm:p-5 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold tracking-wide text-zinc-800 dark:text-zinc-100">
                      {log.subject}
                    </h3>
                    <span className="rounded-full bg-zinc-100 dark:bg-zinc-700 px-2.5 py-0.5 text-xs text-zinc-600 dark:text-zinc-300 font-mono font-semibold">
                      {log.topics.length} {log.topics.length === 1 ? 'topic' : 'topics'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Studied {formatFullDate(log.studyDate)}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleDeleteLog(log._id)}
                  className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition"
                  title="Delete Study Log"
                >
                  <Trash2 className="h-4.5 w-4.5" />
                </button>
              </div>

              <ul className="space-y-1 pl-1">
                {log.topics.map((topic, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="text-zinc-400 dark:text-zinc-500 select-none">•</span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-700/80">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                  Revision Matrix
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {log.revisions.map((rev) => {
                    const overdue = !rev.completed && isPastDay(rev.dueDate);
                    const isBusy = togglingKey === `${log._id}-${rev.slot}`;

                    let chipClasses =
                      'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/60';
                    if (rev.completed) {
                      chipClasses =
                        'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-500';
                    } else if (overdue) {
                      chipClasses =
                        'border-red-300 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100/70 dark:hover:bg-red-950/50';
                    }

                    return (
                      <button
                        key={rev.slot}
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleSlot(log._id, rev.slot, rev.completed)}
                        className={`flex flex-col items-center justify-center rounded-md border px-2 py-2 text-center transition cursor-pointer disabled:opacity-60 ${chipClasses}`}
                        title={
                          rev.completed
                            ? `D${rev.slot} completed — click to unmark`
                            : overdue
                              ? `D${rev.slot} overdue (${formatFullDate(rev.dueDate)}) — click to mark revised`
                              : `D${rev.slot} due ${formatFullDate(rev.dueDate)} — click to mark revised`
                        }
                      >
                        <span className="flex items-center gap-1 text-xs font-bold">
                          {rev.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                          <span>D{rev.slot}</span>
                        </span>
                        <span
                          className={`text-[10px] mt-0.5 font-mono ${
                            rev.completed
                              ? 'text-emerald-100'
                              : overdue
                                ? 'text-red-600/80 dark:text-red-300/80'
                                : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {formatShortDate(rev.dueDate)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RevisionTracker;
