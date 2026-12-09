import crypto from 'crypto';
import express from 'express';
import { runRevisionReminder } from '../jobs/revisionReminder.js';

const router = express.Router();

const isSecretValid = (provided, expected) => {
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
};

router.post('/revision-reminder', async (req, res) => {
  try {
    const expectedSecret = process.env.CRON_SECRET;
    if (!expectedSecret) {
      return res.status(500).json({ message: 'CRON_SECRET is not configured on the server' });
    }

    const providedSecret = req.get('x-cron-secret') || '';
    if (!isSecretValid(providedSecret, expectedSecret)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const force = req.query.force === 'true';
    const result = await runRevisionReminder({ force });

    return res.status(200).json({
      ok: true,
      sent: result.sent,
      items: result.items,
      skipped: result.skipped,
      reason: result.reason,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

export default router;
