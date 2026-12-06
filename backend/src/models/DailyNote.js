import mongoose from 'mongoose';
import { normalizeToLocalMidnight } from './RevisionLog.js';

const dailyNoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    entryDate: {
      type: Date,
      required: true,
      default: () => normalizeToLocalMidnight(new Date()),
    },
    notes: {
      type: String,
      default: '',
    },
    shortcomings: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

dailyNoteSchema.index({ userId: 1, entryDate: -1, createdAt: -1 });

const DailyNote = mongoose.model('DailyNote', dailyNoteSchema);
export default DailyNote;
