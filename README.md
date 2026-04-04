# Outreach Dashboard

Web dashboard for the Lightwork Homes Health cold email outreach system.

## Features

- **Today Plan / Action Queue**: Compact execution list at the top of Focus, ranked by urgency and warmth with draft or note context for the next touch
- **Campaign Snapshot**: Ranked campaign cards showing where overdue work, warm conversations, and wins are concentrated
- **Focus View**: Revenue-first action board for overdue follow-ups, due-today leads, warm conversations, and stale active leads
- **Pipeline View**: Kanban-style board showing leads across all stages (New → Won/Lost/Ghosted)
- **List View**: Sortable table of all leads with key details
- **Calendar View**: Follow-up schedule organized by date
- **Lead Search**: Fast dashboard-wide filtering by name, company, domain, or email
- **Real-time Stats**: Total leads, active pipeline, conversion rate, average touches
- **Campaign Filtering**: Filter leads by campaign
- **Auto-refresh**: Updates every 30 seconds

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- Vercel deployment

## Local Development

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Deployment

Deployed to Vercel. Push to `main` branch triggers auto-deployment.

## Data Source

Reads from `../leads.json` (managed by the `outreach` CLI).

## Today Plan Logic

The Focus view now includes a compact execution queue that prioritizes active leads using:

- Follow-up timing, with overdue and due-today work first
- Warmth, with replied and meeting-stage leads lifted toward the top
- Existing action context, surfacing the latest draft subject/body when available
- Recent activity context, falling back to the latest touch log or note when no draft exists

## Campaign Snapshot Logic

The dashboard also surfaces the top campaigns to focus on, ranked by:

- Number of overdue follow-ups
- Leads due today
- Warm replied / meeting-stage conversations
- Active pipeline volume and recorded wins

Clicking a campaign card applies that campaign filter instantly.

## Status Legend

- **New**: Just added, not yet researched
- **Researched**: LinkedIn/web research completed
- **Enriched**: Email found via Prospeo
- **Drafted**: Email draft generated
- **Contacted**: First email sent
- **Replied**: Lead responded
- **Meeting**: Meeting scheduled
- **Won**: Converted to customer
- **Lost**: Not interested
- **Ghosted**: No response after breakup email

---

Built by Bobby for Jay @ Lightwork Homes Health
