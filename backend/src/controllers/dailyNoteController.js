import DailyNote from '../models/DailyNote.js';
import { normalizeToLocalMidnight } from '../models/RevisionLog.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getEndOfLocalDay = (midnightDate) =>
  new Date(
    midnightDate.getFullYear(),
    midnightDate.getMonth(),
    midnightDate.getDate(),
    23,
    59,
    59,
    999
  );

const getDailyNotes = async (req, res) => {
  try {
    const query = { userId: req.user._id };
    const { q, date, from, to } = req.query;

    if (date) {
      const targetMidnight = normalizeToLocalMidnight(date);
      if (!targetMidnight) {
        return res.status(400).json({ message: 'Invalid date filter' });
      }
      query.entryDate = {
        $gte: targetMidnight,
        $lte: getEndOfLocalDay(targetMidnight),
      };
    } else if (from || to) {
      query.entryDate = {};
      if (from) {
        const fromMidnight = normalizeToLocalMidnight(from);
        if (!fromMidnight) {
          return res.status(400).json({ message: 'Invalid from date' });
        }
        query.entryDate.$gte = fromMidnight;
      }
      if (to) {
        const toMidnight = normalizeToLocalMidnight(to);
        if (!toMidnight) {
          return res.status(400).json({ message: 'Invalid to date' });
        }
        query.entryDate.$lte = getEndOfLocalDay(toMidnight);
      }
    }

    if (q && typeof q === 'string' && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      query.$or = [{ notes: regex }, { shortcomings: regex }];
    }

    const entries = await DailyNote.find(query).sort({ entryDate: -1, createdAt: -1 });
    res.json(entries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createDailyNote = async (req, res) => {
  const { entryDate, notes, shortcomings } = req.body || {};

  const cleanNotes = typeof notes === 'string' ? notes.trim() : '';
  const cleanShortcomings = typeof shortcomings === 'string' ? shortcomings.trim() : '';

  if (!cleanNotes && !cleanShortcomings) {
    return res.status(400).json({ message: 'Please enter daily notes or shortcomings' });
  }

  const normalizedDate = entryDate
    ? normalizeToLocalMidnight(entryDate)
    : normalizeToLocalMidnight(new Date());

  if (!normalizedDate) {
    return res.status(400).json({ message: 'Invalid entryDate' });
  }

  try {
    const created = await DailyNote.create({
      userId: req.user._id,
      entryDate: normalizedDate,
      notes: cleanNotes,
      shortcomings: cleanShortcomings,
    });
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateDailyNote = async (req, res) => {
  const { entryDate, notes, shortcomings } = req.body || {};

  try {
    const entry = await DailyNote.findOne({ _id: req.params.id, userId: req.user._id });
    if (!entry) {
      return res.status(404).json({ message: 'Daily note entry not found' });
    }

    const nextNotes = notes !== undefined ? String(notes).trim() : entry.notes;
    const nextShortcomings =
      shortcomings !== undefined ? String(shortcomings).trim() : entry.shortcomings;

    if (!nextNotes && !nextShortcomings) {
      return res.status(400).json({ message: 'Daily notes and shortcomings cannot both be empty' });
    }

    if (entryDate !== undefined) {
      const normalizedDate = normalizeToLocalMidnight(entryDate);
      if (!normalizedDate) {
        return res.status(400).json({ message: 'Invalid entryDate' });
      }
      entry.entryDate = normalizedDate;
    }

    entry.notes = nextNotes;
    entry.shortcomings = nextShortcomings;

    await entry.save();
    res.json(entry);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteDailyNote = async (req, res) => {
  try {
    const result = await DailyNote.deleteOne({ _id: req.params.id, userId: req.user._id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Daily note entry not found' });
    }
    res.json({ message: 'Daily note entry deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export {
  getDailyNotes,
  createDailyNote,
  updateDailyNote,
  deleteDailyNote,
};
