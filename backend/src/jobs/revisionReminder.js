import cron from 'node-cron';
import mongoose from 'mongoose';
import transporter from '../config/mailer.js';
import RevisionLog, { normalizeToLocalMidnight } from '../models/RevisionLog.js';

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatDisplayDate = (date) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const buildEmailContent = (rows, todayLabel) => {
  const htmlRows = rows
    .map(
      (row) => `
        <tr>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e4e4e7; font-weight: 600; color: #18181b;">${escapeHtml(row.subject)}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e4e4e7; color: #27272a;">${escapeHtml(row.topic)}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e4e4e7; font-family: monospace; font-weight: 600; color: #18181b;">D${row.slot}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e4e4e7; color: #52525b;">${escapeHtml(row.studyDate)}</td>
        </tr>
      `
    )
    .join('');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 680px; margin: 0 auto; color: #18181b;">
      <h2 style="margin-bottom: 6px; font-size: 18px; color: #18181b;">Revision Reminder — ${escapeHtml(todayLabel)}</h2>
      <p style="margin-top: 0; margin-bottom: 16px; font-size: 14px; color: #52525b;">
        You have ${rows.length} topic${rows.length === 1 ? '' : 's'} scheduled for spaced-repetition revision today.
      </p>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #e4e4e7; font-size: 14px;">
        <thead>
          <tr style="background-color: #f4f4f5; text-align: left;">
            <th style="padding: 10px 12px; border-bottom: 1px solid #e4e4e7; color: #3f3f46;">Subject</th>
            <th style="padding: 10px 12px; border-bottom: 1px solid #e4e4e7; color: #3f3f46;">Topic</th>
            <th style="padding: 10px 12px; border-bottom: 1px solid #e4e4e7; color: #3f3f46;">Revision Slot</th>
            <th style="padding: 10px 12px; border-bottom: 1px solid #e4e4e7; color: #3f3f46;">Study Date</th>
          </tr>
        </thead>
        <tbody>
          ${htmlRows}
        </tbody>
      </table>
    </div>
  `;

  const textLines = [
    `Revision Reminder - ${todayLabel}`,
    '',
    ...rows.map(
      (row) => `- ${row.subject} | ${row.topic} | D${row.slot} | Studied: ${row.studyDate}`
    ),
  ];

  return {
    html,
    text: textLines.join('\n'),
  };
};

export const runRevisionReminder = async () => {
  if (!transporter) {
    console.warn('[RevisionReminder] Skipping run: mailer transporter is not configured.');
    return;
  }

  if (mongoose.connection.readyState !== 1) {
    console.warn('[RevisionReminder] Skipping run: MongoDB is not connected.');
    return;
  }

  const fromAddress = (process.env.REVISION_EMAIL_USER || '').trim();
  const toAddress = (process.env.REVISION_EMAIL_TO || fromAddress).trim();
  if (!fromAddress || !toAddress) {
    console.warn('[RevisionReminder] Skipping run: missing REVISION_EMAIL_USER or REVISION_EMAIL_TO.');
    return;
  }

  try {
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

    const candidateLogs = await RevisionLog.find({
      revisions: {
        $elemMatch: {
          dueDate: { $gte: startOfToday, $lte: endOfToday },
          completed: false,
        },
      },
    });

    const userGroups = new Map();

    for (const log of candidateLogs) {
      const dueRevisions = log.revisions.filter(
        (rev) =>
          !rev.completed &&
          rev.dueDate >= startOfToday &&
          rev.dueDate <= endOfToday &&
          !log.emailSentFor.includes(rev.slot)
      );

      if (dueRevisions.length === 0) continue;

      const userKey = String(log.userId);
      if (!userGroups.has(userKey)) {
        userGroups.set(userKey, []);
      }
      userGroups.get(userKey).push({ log, dueRevisions });
    }

    const todayLabel = formatDisplayDate(startOfToday);

    for (const [userKey, entries] of userGroups.entries()) {
      const rows = [];
      const updates = [];

      for (const { log, dueRevisions } of entries) {
        const studyDateStr = formatDisplayDate(log.studyDate);
        const slotsForLog = dueRevisions.map((rev) => rev.slot);

        for (const rev of dueRevisions) {
          for (const topic of log.topics) {
            rows.push({
              subject: log.subject,
              topic,
              slot: rev.slot,
              studyDate: studyDateStr,
            });
          }
        }

        updates.push({ logId: log._id, slots: slotsForLog });
      }

      if (rows.length === 0) continue;

      const { html, text } = buildEmailContent(rows, todayLabel);

      try {
        await transporter.sendMail({
          from: fromAddress,
          to: toAddress,
          subject: `Revision Reminder (${todayLabel}) — ${rows.length} topic${rows.length === 1 ? '' : 's'} due`,
          text,
          html,
        });

        await Promise.all(
          updates.map(({ logId, slots }) =>
            RevisionLog.updateOne(
              { _id: logId },
              { $addToSet: { emailSentFor: { $each: slots } } }
            )
          )
        );

        console.info(
          `[RevisionReminder] Sent reminder email for user ${userKey} (${rows.length} item(s)).`
        );
      } catch (mailError) {
        console.error(
          `[RevisionReminder] Failed to send reminder email for user ${userKey}: ${mailError.message}`
        );
      }
    }
  } catch (error) {
    console.error(`[RevisionReminder] Job execution error: ${error.message}`);
  }
};

export const startRevisionReminder = () => {
  if (!transporter) {
    console.warn(
      '[RevisionReminder] Cron job not scheduled because email environment variables are incomplete.'
    );
    return null;
  }

  return cron.schedule('30 23 * * *', () => {
    runRevisionReminder();
  }, {
    timezone: 'Asia/Kolkata',
  });
};
