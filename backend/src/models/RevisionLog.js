import mongoose from 'mongoose';

export const REVISION_SLOTS = [1, 3, 7, 15, 30, 60];

/**
 * Normalize a Date or YYYY-MM-DD / ISO string to local midnight (00:00:00.000).
 * YYYY-MM-DD strings are parsed as local calendar dates to avoid UTC offset shifts.
 */
export const normalizeToLocalMidnight = (input = new Date()) => {
  if (typeof input === 'string') {
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]) - 1;
      const day = Number(dateOnlyMatch[3]);
      return new Date(year, month, day, 0, 0, 0, 0);
    }
  }

  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) {
    return null;
  }
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
};

/**
 * Build the six spaced-repetition revision slots relative to a normalized studyDate.
 */
export const buildRevisionSchedule = (studyDate) => {
  const base = normalizeToLocalMidnight(studyDate);
  return REVISION_SLOTS.map((slot) => ({
    slot,
    dueDate: new Date(base.getFullYear(), base.getMonth(), base.getDate() + slot, 0, 0, 0, 0),
    completed: false,
  }));
};

const revisionSlotSchema = new mongoose.Schema(
  {
    slot: {
      type: Number,
      enum: REVISION_SLOTS,
      required: true,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
  },
  { _id: false }
);

const revisionLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    topics: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'At least one topic is required',
      },
    },
    studyDate: {
      type: Date,
      required: true,
      default: () => normalizeToLocalMidnight(new Date()),
    },
    revisions: {
      type: [revisionSlotSchema],
      default: () => buildRevisionSchedule(new Date()),
    },
    emailSentFor: {
      type: [Number],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

revisionLogSchema.index({ userId: 1, studyDate: -1 });
revisionLogSchema.index({ 'revisions.dueDate': 1, 'revisions.completed': 1 });

const RevisionLog = mongoose.model('RevisionLog', revisionLogSchema);
export default RevisionLog;
