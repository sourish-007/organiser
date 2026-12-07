import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './src/config/db.js';
import { runRevisionReminder } from './src/jobs/revisionReminder.js';

const main = async () => {
  try {
    await connectDB();

    if (mongoose.connection.readyState !== 1) {
      console.error('MongoDB connection not established. Aborting reminder run.');
      process.exit(1);
    }

    await runRevisionReminder();
    process.exit(0);
  } catch (error) {
    console.error(`Revision reminder script failed: ${error.message}`);
    process.exit(1);
  }
};

main();
