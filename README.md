# Current Affairs Knowledge Manager

A premium minimal workspace designed for organizing current affairs and essay pointers.

## Core Use Cases

### 1. Chronological Current Affairs Organization
*   **Structured Timeline**: Organize news, reports, and policies by Year -> Month -> Subject -> Topic.
*   **Simultaneous Multi-Level Contexts**: Expand multiple months and subjects concurrently to reference and compare facts across different periods.
*   **Syllabus Segregation**: Separate knowledge inside topics into Prelims Pointers (objective facts) and Mains Pointers (analytical arguments).

### 2. Consolidated Thematic Essay Preparation
*   **Thematic Topics**: Maintain a flat registry of philosophical and thematic essay topics (e.g., Democracy, Climate Change, Globalization) independent of chronological constraints.
*   **Pointers and Quotes**: Accumulate, edit, and reorder critical quotes, statistics, hook lines, and arguments for each essay theme.
*   **Thematic Descriptions**: Add contextual descriptions and thesis statements to define the scope of each essay topic.

### 3. Integrated Study Notes & Autosaving
*   **Continuous Drafting**: Write detailed, unstructured background notes and analyses for topics in a dedicated space.
*   **Fail-Safe Autosave**: Automatic background saving with state indicators (Drafting, Saving, Saved) to guarantee progress is never lost.
*   **Unsaved Changes Safeguard**: Warning notifications if attempting to navigate away or close the browser tab while drafting notes.

### 4. Global Instant Search & Navigation
*   **Universal Search Index**: Search across Subjects, Topic titles, Prelims pointers, Mains pointers, Essay pointers, and Notes.
*   **One-Click Navigation**: Instantly traverse directly to any matched search result, auto-selecting the year and expanding the relevant hierarchy node.

## Revision Email Reminders

A daily email (05:00 IST) lists the spaced-repetition revisions due that day. The server pins its timezone to `Asia/Kolkata` so "today" is the same on every host.

### Backend environment variables
*   `MONGODB_URI`, `JWT_SECRET` – as usual.
*   `REVISION_EMAIL_TO` – recipient address(es), comma-separated.
*   **Option A – SMTP** (local development, or a host that allows outbound SMTP): `REVISION_EMAIL_HOST`, `REVISION_EMAIL_PORT`, `REVISION_EMAIL_SECURE`, `REVISION_EMAIL_USER`, `REVISION_EMAIL_PASS` (for Gmail use an App Password).
*   **Option B – HTTPS via [Resend](https://resend.com)** (required on Render's free tier, which blocks outbound SMTP ports 25/465/587): set `RESEND_API_KEY`. It takes precedence over SMTP. Without a verified domain Resend only delivers to the email address of your Resend account, from `onboarding@resend.dev`; set `REVISION_EMAIL_FROM` once you verify a domain.
*   `CRON_SECRET` – shared secret for the HTTP trigger below.

### Triggering on a host that sleeps (e.g. Render free tier)
Idle free services stop, so the in-process 05:00 timer never fires. Have an external scheduler (cron-job.org, GitHub Actions, ...) call the backend daily at 05:00 IST (`30 23 * * *` UTC):

```
POST https://<backend>/api/cron/revision-reminder
x-cron-secret: <CRON_SECRET>
```

Allow a long request timeout (a sleeping service needs ~1 minute to wake) or ping `/api/health` a few minutes earlier. The endpoint returns `200` on success (or when nothing is due) and `502`/`503`/`500` with a `reason` and `error` when sending fails. Add `?force=true` to resend reminders that were already emailed today.
