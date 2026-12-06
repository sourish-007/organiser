import express from 'express';
import {
  getRevisions,
  createRevision,
  toggleRevisionSlot,
  deleteRevision,
  getDueToday,
} from '../controllers/revisionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/due/today', getDueToday);
router.route('/').get(getRevisions).post(createRevision);
router.patch('/:id/revisions/:slot', toggleRevisionSlot);
router.delete('/:id', deleteRevision);

export default router;
