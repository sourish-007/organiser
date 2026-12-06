import express from 'express';
import {
  getDailyNotes,
  createDailyNote,
  updateDailyNote,
  deleteDailyNote,
} from '../controllers/dailyNoteController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/').get(getDailyNotes).post(createDailyNote);
router.route('/:id').put(updateDailyNote).delete(deleteDailyNote);

export default router;
