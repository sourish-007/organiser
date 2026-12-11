// Revision due dates and the daily reminder window are computed in server-local time, and the
// reminder fires at 05:00 IST (23:30 UTC the previous day). Hosts such as Render default to UTC,
// which makes the job think it is still "yesterday" and emails every reminder a day late.
export const APP_TIMEZONE = 'Asia/Kolkata';

process.env.TZ = APP_TIMEZONE;
