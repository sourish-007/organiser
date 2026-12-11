import 'dotenv/config';
import './src/config/timezone.js';
import express from 'express';
import cors from 'cors';
import connectDB from './src/config/db.js';
import authRoutes from './src/routes/authRoutes.js';
import yearRoutes from './src/routes/yearRoutes.js';
import monthRoutes from './src/routes/monthRoutes.js';
import subjectRoutes from './src/routes/subjectRoutes.js';
import topicRoutes from './src/routes/topicRoutes.js';
import essayPointerRoutes from './src/routes/essayPointerRoutes.js';
import revisionRoutes from './src/routes/revisionRoutes.js';
import dailyNoteRoutes from './src/routes/dailyNoteRoutes.js';
import cronRoutes from './src/routes/cronRoutes.js';
import dbCheck from './src/middleware/dbCheckMiddleware.js';
import transporter from './src/config/mailer.js';
import { startRevisionReminder } from './src/jobs/revisionReminder.js';

const app = express();
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  startRevisionReminder();

  if (transporter) {
    transporter
      .verify()
      .then(() => {
        console.info('[RevisionMailer] SMTP transporter verified and ready.');
      })
      .catch((err) => {
        console.error(`[RevisionMailer] SMTP verification failed: ${err.message}`);
        if (['ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'ECONNREFUSED'].includes(err.code)) {
          console.error(
            '[RevisionMailer] Could not reach the SMTP server. If this runs on Render\'s free tier, outbound ports 25/465/587 are blocked: set RESEND_API_KEY to send over HTTPS, or use a paid instance.'
          );
        }
      });
  }
});

const allowedOrigins = [
  'http://localhost:5173',
  'https://organiser-vwtv.onrender.com'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());
app.use(dbCheck);

app.use('/api/auth', authRoutes);
app.use('/api/years', yearRoutes);
app.use('/api/months', monthRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/essay-pointers', essayPointerRoutes);
app.use('/api/revisions', revisionRoutes);
app.use('/api/daily-notes', dailyNoteRoutes);
app.use('/api/cron', cronRoutes);

app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

app.get('/api/health', (req, res) => res.status(200).json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`[Server] Timezone TZ=${process.env.TZ} | Local time: ${new Date().toString()}`);
});