import RevisionLog, {
  REVISION_SLOTS,
  normalizeToLocalMidnight,
  buildRevisionSchedule,
} from '../models/RevisionLog.js';

const getTodayRange = () => {
  const startOfToday = normalizeToLocalMidnight(new Date());
  const endOfToday = new Date(
    startOfToday.getFullYear(),
    startOfToday.getMonth(),
    startOfToday.getDate(),
    23,
    59,
    59,
    999
  );
  return { startOfToday, endOfToday };
};

const parseTopicsInput = (topics) => {
  let rawList = [];
  if (typeof topics === 'string') {
    rawList = topics.split(',');
  } else if (Array.isArray(topics)) {
    rawList = topics.map((item) => String(item));
  } else {
    return [];
  }

  const seen = new Set();
  const cleaned = [];
  for (const item of rawList) {
    const trimmed = item.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      cleaned.push(trimmed);
    }
  }
  return cleaned;
};

const getRevisions = async (req, res) => {
  try {
    const query = { userId: req.user._id };
    const { from, to } = req.query;

    if (from || to) {
      query.studyDate = {};
      if (from) {
        const fromDate = normalizeToLocalMidnight(from);
        if (!fromDate) {
          return res.status(400).json({ message: 'Invalid from date' });
        }
        query.studyDate.$gte = fromDate;
      }
      if (to) {
        const toMidnight = normalizeToLocalMidnight(to);
        if (!toMidnight) {
          return res.status(400).json({ message: 'Invalid to date' });
        }
        query.studyDate.$lte = new Date(
          toMidnight.getFullYear(),
          toMidnight.getMonth(),
          toMidnight.getDate(),
          23,
          59,
          59,
          999
        );
      }
    }

    const logs = await RevisionLog.find(query).sort({ studyDate: -1, createdAt: -1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createRevision = async (req, res) => {
  const { subject, topics, studyDate } = req.body;

  if (!subject || typeof subject !== 'string' || !subject.trim()) {
    return res.status(400).json({ message: 'Subject is required' });
  }

  const parsedTopics = parseTopicsInput(topics);
  if (parsedTopics.length === 0) {
    return res.status(400).json({ message: 'At least one topic is required' });
  }

  const normalizedDate = studyDate ? normalizeToLocalMidnight(studyDate) : normalizeToLocalMidnight(new Date());
  if (!normalizedDate) {
    return res.status(400).json({ message: 'Invalid studyDate' });
  }

  try {
    const newLog = await RevisionLog.create({
      userId: req.user._id,
      subject: subject.trim(),
      topics: parsedTopics,
      studyDate: normalizedDate,
      revisions: buildRevisionSchedule(normalizedDate),
    });
    res.status(201).json(newLog);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const toggleRevisionSlot = async (req, res) => {
  const slotNumber = Number(req.params.slot);
  if (!REVISION_SLOTS.includes(slotNumber)) {
    return res.status(400).json({ message: 'Invalid revision slot' });
  }

  const { completed } = req.body || {};
  if (completed !== undefined && typeof completed !== 'boolean') {
    return res.status(400).json({ message: 'completed must be a boolean' });
  }

  try {
    const log = await RevisionLog.findOne({ _id: req.params.id, userId: req.user._id });
    if (!log) {
      return res.status(404).json({ message: 'Revision log not found' });
    }

    const slotEntry = log.revisions.find((rev) => rev.slot === slotNumber);
    if (!slotEntry) {
      return res.status(404).json({ message: 'Revision slot not found on log' });
    }

    const nextCompleted = completed !== undefined ? completed : !slotEntry.completed;
    slotEntry.completed = nextCompleted;
    slotEntry.completedAt = nextCompleted ? new Date() : undefined;

    await log.save();
    res.json(log);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteRevision = async (req, res) => {
  try {
    const result = await RevisionLog.deleteOne({ _id: req.params.id, userId: req.user._id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Revision log not found' });
    }
    res.json({ message: 'Revision log deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getDueToday = async (req, res) => {
  try {
    const { startOfToday, endOfToday } = getTodayRange();

    const logs = await RevisionLog.find({
      userId: req.user._id,
      revisions: {
        $elemMatch: {
          dueDate: { $gte: startOfToday, $lte: endOfToday },
          completed: false,
        },
      },
    }).sort({ studyDate: -1 });

    const dueItems = [];
    for (const log of logs) {
      const matchingSlots = log.revisions.filter(
        (rev) => !rev.completed && rev.dueDate >= startOfToday && rev.dueDate <= endOfToday
      );
      for (const rev of matchingSlots) {
        for (const topic of log.topics) {
          dueItems.push({
            subject: log.subject,
            topic,
            slot: rev.slot,
            dueDate: rev.dueDate,
            logId: log._id,
          });
        }
      }
    }

    res.json(dueItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export {
  getRevisions,
  createRevision,
  toggleRevisionSlot,
  deleteRevision,
  getDueToday,
};
