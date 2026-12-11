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

const FAILURE_STATUS_BY_REASON = {
  'mailer-not-configured': 500,
  'missing-addresses': 500,
  'job-error': 500,
  'db-not-connected': 503,
  'smtp-error': 502,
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

    // Surface failures via the HTTP status so the external scheduler can flag/retry them.
    const failureStatus = FAILURE_STATUS_BY_REASON[result.reason];
    const failed = failureStatus !== undefined && result.sent === 0;

    return res.status(failed ? failureStatus : 200).json({
      ok: !failed,
      sent: result.sent,
      items: result.items,
      skipped: result.skipped,
      reason: result.reason,
      error: result.error || null,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

export default router;
