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

## Deployment on Render

In-process `node-cron` scheduling inside the web service was removed because Render free web services sleep when idle and stop in-memory timers. Instead, the backend API runs as a Web Service and the revision reminder email job runs as a separate Render Cron Job.

### Web Service
*   **Root Directory**: `backend`
*   **Build Command**: `npm install`
*   **Start Command**: `npm start`
*   **Note**: The web service no longer schedules or runs any in-process cron jobs.

### Cron Job (Revision Reminder)
*   **Repository**: Same repository
*   **Root Directory**: `backend`
*   **Build Command**: `npm install`
*   **Start Command**: `npm run reminder`
*   **Schedule**: `0 0 * * *` (Render Cron Jobs run in UTC)
*   **Environment Variables**: Copy all `REVISION_EMAIL_*` variables (`REVISION_EMAIL_HOST`, `REVISION_EMAIL_PORT`, `REVISION_EMAIL_SECURE`, `REVISION_EMAIL_USER`, `REVISION_EMAIL_PASS`, `REVISION_EMAIL_TO`) along with `MONGODB_URI` and `JWT_SECRET` into the Cron Job's environment.
