'use client';

import type { ReactNode } from 'react';
import { useCallback, useEffect, useState } from 'react';

interface LeadTouch {
  date?: string;
  type?: string;
  note?: string;
}

interface LeadDraft {
  date?: string;
  template?: string;
  subject?: string;
  body?: string;
}

interface Lead {
  id?: number | string;
  name?: string;
  first_name?: string;
  last_name?: string;
  title?: string;
  company?: string;
  domain?: string;
  email?: string;
  campaign?: string;
  status?: string;
  sequence_step?: string;
  touches?: number;
  touches_log?: LeadTouch[];
  next_followup?: string | null;
  notes?: string[];
  drafts?: LeadDraft[];
  created?: string;
  updated?: string;
}

interface LeadsData {
  meta?: { version?: number; updated?: string };
  leads?: Lead[];
}

const STATUSES = [
  { key: 'new', label: 'New', color: 'bg-gray-100 text-gray-800' },
  { key: 'researched', label: 'Researched', color: 'bg-blue-100 text-blue-800' },
  { key: 'enriched', label: 'Enriched', color: 'bg-purple-100 text-purple-800' },
  { key: 'drafted', label: 'Drafted', color: 'bg-yellow-100 text-yellow-800' },
  { key: 'contacted', label: 'Contacted', color: 'bg-orange-100 text-orange-800' },
  { key: 'replied', label: 'Replied', color: 'bg-green-100 text-green-800' },
  { key: 'meeting', label: 'Meeting', color: 'bg-teal-100 text-teal-800' },
  { key: 'won', label: 'Won', color: 'bg-emerald-100 text-emerald-800' },
  { key: 'lost', label: 'Lost', color: 'bg-red-100 text-red-800' },
  { key: 'ghosted', label: 'Ghosted', color: 'bg-gray-200 text-gray-700' },
] as const;

type DashboardView = 'focus' | 'pipeline' | 'list' | 'calendar';
type StatusDefinition = (typeof STATUSES)[number];

interface FocusGroups {
  overdue: Lead[];
  dueToday: Lead[];
  warm: Lead[];
  stale: Lead[];
}

type FocusBucket = keyof FocusGroups;

const VIEW_OPTIONS: Array<{ key: DashboardView; label: string }> = [
  { key: 'focus', label: 'Focus' },
  { key: 'pipeline', label: 'Pipeline' },
  { key: 'list', label: 'List' },
  { key: 'calendar', label: 'Calendar' },
];

const CLOSED_STATUSES = new Set(['won', 'lost', 'ghosted']);
const WARM_STATUSES = new Set(['replied', 'meeting']);
const STATUS_PRIORITY: Record<string, number> = {
  meeting: 0,
  replied: 1,
  contacted: 2,
  drafted: 3,
  enriched: 4,
  researched: 5,
  new: 6,
  won: 7,
  lost: 8,
  ghosted: 9,
};

const SUMMARY_CARD_STYLES = {
  default: {
    surface: 'bg-white border-gray-200',
    value: 'text-gray-900',
  },
  overdue: {
    surface: 'bg-red-50 border-red-100',
    value: 'text-red-700',
  },
  dueToday: {
    surface: 'bg-amber-50 border-amber-100',
    value: 'text-amber-700',
  },
  warm: {
    surface: 'bg-emerald-50 border-emerald-100',
    value: 'text-emerald-700',
  },
  stale: {
    surface: 'bg-slate-100 border-slate-200',
    value: 'text-slate-700',
  },
} as const;

const FOCUS_SECTION_META = {
  overdue: {
    title: 'Overdue follow-ups',
    description: 'Active leads with a next follow-up date before today.',
    empty: 'No overdue follow-ups right now.',
    surface: 'bg-red-50/60 border-red-200',
    badge: 'bg-red-100 text-red-700',
  },
  dueToday: {
    title: 'Due today',
    description: 'Active leads that should be touched before the day ends.',
    empty: 'Nothing is due today.',
    surface: 'bg-amber-50/60 border-amber-200',
    badge: 'bg-amber-100 text-amber-700',
  },
  warm: {
    title: 'Warm conversations',
    description: 'Replied and meeting-stage leads that are closest to revenue.',
    empty: 'No warm conversations are active.',
    surface: 'bg-emerald-50/60 border-emerald-200',
    badge: 'bg-emerald-100 text-emerald-700',
  },
  stale: {
    title: 'Stale active leads',
    description: 'Active leads with no update for more than 7 days.',
    empty: 'No stale active leads right now.',
    surface: 'bg-slate-100/90 border-slate-200',
    badge: 'bg-slate-200 text-slate-700',
  },
} as const;

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export default function Dashboard() {
  const [data, setData] = useState<LeadsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<DashboardView>('focus');
  const [selectedCampaign, setSelectedCampaign] = useState('all');

  const fetchLeads = useCallback(async () => {
    try {
      const res = await fetch('/api/leads', { cache: 'no-store' });

      if (!res.ok) {
        throw new Error(`Request failed with status ${res.status}`);
      }

      const json = (await res.json()) as LeadsData;

      setData({
        meta: json.meta ?? { version: 1, updated: new Date().toISOString() },
        leads: Array.isArray(json.leads) ? json.leads : [],
      });
    } catch (error) {
      console.error('Error fetching leads:', error);
      setData((current) =>
        current ?? {
          meta: { version: 1, updated: new Date().toISOString() },
          leads: [],
        },
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLeads();

    const interval = window.setInterval(() => {
      void fetchLeads();
    }, 30000);

    return () => window.clearInterval(interval);
  }, [fetchLeads]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-red-600">Error loading leads</div>
      </div>
    );
  }

  const leads = Array.isArray(data.leads) ? data.leads : [];
  const campaigns = [
    'all',
    ...new Set(
      leads
        .map((lead) => lead.campaign?.trim())
        .filter((campaign): campaign is string => Boolean(campaign)),
    ),
  ];

  const filteredLeads =
    selectedCampaign === 'all'
      ? leads
      : leads.filter((lead) => (lead.campaign?.trim() ?? '') === selectedCampaign);

  const activeLeads = filteredLeads.filter((lead) => isActiveLead(lead.status));
  const today = new Date();
  const focusGroups = createFocusGroups(activeLeads, today);
  const lastUpdatedLabel = formatDateTime(data.meta?.updated);

  const summaryCards = [
    {
      label: 'Total Leads',
      value: filteredLeads.length,
      note: 'All leads in the selected campaign view.',
      style: SUMMARY_CARD_STYLES.default,
    },
    {
      label: 'Active Pipeline',
      value: activeLeads.length,
      note: 'Open leads excluding won, lost, and ghosted.',
      style: SUMMARY_CARD_STYLES.default,
    },
    {
      label: 'Overdue',
      value: focusGroups.overdue.length,
      note: 'Past-due follow-ups that need action first.',
      style: SUMMARY_CARD_STYLES.overdue,
    },
    {
      label: 'Due Today',
      value: focusGroups.dueToday.length,
      note: 'Touches that should happen before end of day.',
      style: SUMMARY_CARD_STYLES.dueToday,
    },
    {
      label: 'Warm Conversations',
      value: focusGroups.warm.length,
      note: 'Replied and meeting-stage leads.',
      style: SUMMARY_CARD_STYLES.warm,
    },
    {
      label: 'Stale Active',
      value: focusGroups.stale.length,
      note: 'Open leads untouched for more than 7 days.',
      style: SUMMARY_CARD_STYLES.stale,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Outreach Dashboard</h1>
              <p className="mt-1 text-sm text-gray-500">Last updated: {lastUpdatedLabel}</p>
            </div>
            <button
              onClick={() => void fetchLeads()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white transition hover:bg-blue-700"
            >
              Refresh
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
            {summaryCards.map((card) => (
              <SummaryCard
                key={card.label}
                label={card.label}
                value={card.value}
                note={card.note}
                surfaceClass={card.style.surface}
                valueClass={card.style.value}
              />
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <select
              value={selectedCampaign}
              onChange={(event) => setSelectedCampaign(event.target.value)}
              className="rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              {campaigns.map((campaign) => (
                <option key={campaign} value={campaign}>
                  {campaign === 'all' ? 'All Campaigns' : campaign}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-2">
              {VIEW_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  onClick={() => setView(option.key)}
                  className={`rounded-lg px-4 py-2 transition ${
                    view === option.key
                      ? 'bg-blue-600 text-white'
                      : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {view === 'focus' && <FocusView focusGroups={focusGroups} today={today} />}
        {view === 'pipeline' && <PipelineView leads={filteredLeads} />}
        {view === 'list' && <ListView leads={filteredLeads} />}
        {view === 'calendar' && <CalendarView leads={filteredLeads} />}
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  note,
  surfaceClass,
  valueClass,
}: {
  label: string;
  value: number | string;
  note: string;
  surfaceClass: string;
  valueClass: string;
}) {
  return (
    <div className={`overflow-hidden rounded-xl border ${surfaceClass}`}>
      <div className="px-4 py-5 sm:p-5">
        <dt className="text-sm font-medium text-gray-500">{label}</dt>
        <dd className={`mt-2 text-3xl font-semibold ${valueClass}`}>{value}</dd>
        <p className="mt-2 text-sm text-gray-500">{note}</p>
      </div>
    </div>
  );
}

function FocusView({ focusGroups, today }: { focusGroups: FocusGroups; today: Date }) {
  const sections: FocusBucket[] = ['overdue', 'dueToday', 'warm', 'stale'];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-gray-900">Revenue focus</h2>
        <p className="mt-1 text-sm text-gray-500">
          Lead groups are ranked by urgency using follow-up timing, conversation stage, and
          inactivity. A lead can appear in more than one section when it needs attention.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {sections.map((section) => (
          <FocusSection key={section} section={section} leads={focusGroups[section]} today={today} />
        ))}
      </div>
    </div>
  );
}

function FocusSection({
  section,
  leads,
  today,
}: {
  section: FocusBucket;
  leads: Lead[];
  today: Date;
}) {
  const meta = FOCUS_SECTION_META[section];

  return (
    <section className={`overflow-hidden rounded-2xl border ${meta.surface}`}>
      <div className="border-b border-black/5 px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{meta.title}</h3>
            <p className="mt-1 text-sm text-gray-600">{meta.description}</p>
          </div>
          <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${meta.badge}`}>
            {leads.length}
          </span>
        </div>
      </div>

      <div className="p-4">
        {leads.length > 0 ? (
          <div className="space-y-3">
            {leads.map((lead, index) => (
              <FocusLeadCard
                key={getLeadKey(lead, `${section}-${index}`)}
                lead={lead}
                section={section}
                today={today}
              />
            ))}
          </div>
        ) : (
          <EmptyState>{meta.empty}</EmptyState>
        )}
      </div>
    </section>
  );
}

function PipelineView({ leads }: { leads: Lead[] }) {
  const grouped = STATUSES.reduce<Record<string, Lead[]>>((acc, status) => {
    acc[status.key] = leads.filter((lead) => lead.status === status.key);
    return acc;
  }, {});

  const uncategorizedLeads = leads.filter(
    (lead) => !STATUSES.some((status) => status.key === lead.status),
  );

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
      {STATUSES.map((status) => (
        <div key={status.key} className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">{status.label}</h3>
            <span className={`rounded-full px-2 py-1 text-xs font-medium ${status.color}`}>
              {grouped[status.key]?.length ?? 0}
            </span>
          </div>
          <div className="space-y-2">
            {grouped[status.key]?.map((lead, index) => (
              <LeadCard key={getLeadKey(lead, `${status.key}-${index}`)} lead={lead} />
            ))}
          </div>
        </div>
      ))}

      {uncategorizedLeads.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Uncategorized</h3>
            <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">
              {uncategorizedLeads.length}
            </span>
          </div>
          <div className="space-y-2">
            {uncategorizedLeads.map((lead, index) => (
              <LeadCard key={getLeadKey(lead, `uncategorized-${index}`)} lead={lead} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ListView({ leads }: { leads: Lead[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Name</th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">
              Company
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Email</th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">
              Touches
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">
              Next Follow-up
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {leads.length > 0 ? (
            leads.map((lead, index) => {
              const status = getStatusDefinition(lead.status);

              return (
                <tr key={getLeadKey(lead, `list-${index}`)} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                    {getLeadName(lead)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {lead.company?.trim() || lead.domain?.trim() || '—'}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {lead.email?.trim() || '—'}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${status.color}`}>
                      {status.label}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {getTouchesCount(lead)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {lead.next_followup ? formatDateLabel(lead.next_followup) : '—'}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-500">
                No leads found for this filter.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function CalendarView({ leads }: { leads: Lead[] }) {
  const today = startOfDay(new Date());

  const upcoming = leads
    .filter((lead) => {
      if (!isActiveLead(lead.status)) {
        return false;
      }

      const followup = parseLeadDate(lead.next_followup);

      return followup ? startOfDay(followup).getTime() >= today.getTime() : false;
    })
    .sort((a, b) => {
      const followupCompare = compareNullableNumberAsc(
        getDateStamp(a.next_followup),
        getDateStamp(b.next_followup),
      );

      if (followupCompare !== 0) {
        return followupCompare;
      }

      const statusCompare = compareNullableNumberAsc(
        getStatusPriority(a.status),
        getStatusPriority(b.status),
      );

      if (statusCompare !== 0) {
        return statusCompare;
      }

      return getLeadName(a).localeCompare(getLeadName(b));
    });

  const grouped = upcoming.reduce<Record<string, Lead[]>>((acc, lead) => {
    const followup = parseLeadDate(lead.next_followup);

    if (!followup) {
      return acc;
    }

    const key = formatDateKey(followup);

    if (!acc[key]) {
      acc[key] = [];
    }

    acc[key].push(lead);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([date, dateLeads]) => {
        const isToday = date === formatDateKey(today);

        return (
          <div key={date} className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <h3 className={`font-semibold ${isToday ? 'text-orange-600' : 'text-gray-900'}`}>
                {formatDateHeading(date)}
              </h3>
              {isToday && (
                <span className="rounded bg-orange-100 px-2 py-1 text-xs text-orange-800">
                  TODAY
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
              {dateLeads.map((lead, index) => (
                <LeadCard key={getLeadKey(lead, `${date}-${index}`)} lead={lead} />
              ))}
            </div>
          </div>
        );
      })}

      {upcoming.length === 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">
          No upcoming follow-ups scheduled
        </div>
      )}
    </div>
  );
}

function FocusLeadCard({
  lead,
  section,
  today,
}: {
  lead: Lead;
  section: FocusBucket;
  today: Date;
}) {
  const status = getStatusDefinition(lead.status);
  const touches = getTouchesCount(lead);
  const followupLabel = lead.next_followup ? formatDateLabel(lead.next_followup) : null;
  const updatedAge = getUpdatedAgeDays(lead, today);

  return (
    <article className="rounded-xl border border-white/90 bg-white p-4 shadow-sm shadow-gray-100">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-900">{getLeadName(lead)}</p>
          <p className="mt-1 truncate text-sm text-gray-500">{getLeadSubtitle(lead)}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${getFocusPillClass(
            section,
          )}`}
        >
          {getFocusPriorityLabel(section, lead, today)}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <MetaPill className={status.color}>{status.label}</MetaPill>
        {followupLabel && <MetaPill>Follow-up {followupLabel}</MetaPill>}
        {updatedAge !== null && <MetaPill>Updated {formatAgeLabel(updatedAge)}</MetaPill>}
        {touches > 0 && <MetaPill>{touches} touches</MetaPill>}
      </div>

      {lead.email?.trim() && <p className="mt-3 truncate text-xs text-gray-500">{lead.email.trim()}</p>}
    </article>
  );
}

function LeadCard({ lead }: { lead: Lead }) {
  const status = getStatusDefinition(lead.status);
  const touches = getTouchesCount(lead);

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 transition hover:border-blue-300">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-gray-900">{getLeadName(lead)}</p>
          <p className="truncate text-xs text-gray-500">{lead.company?.trim() || lead.domain?.trim() || '—'}</p>
        </div>
        <span className={`rounded-full px-2 py-1 text-[10px] font-medium ${status.color}`}>
          {status.label}
        </span>
      </div>
      {lead.email?.trim() && <p className="mt-2 truncate text-xs text-gray-500">{lead.email.trim()}</p>}
      {lead.next_followup && (
        <p className="mt-2 text-xs text-gray-400">Next: {formatDateLabel(lead.next_followup)}</p>
      )}
      {touches > 0 && <p className="mt-1 text-xs text-gray-400">{touches} touches</p>}
    </div>
  );
}

function MetaPill({
  children,
  className = 'bg-gray-100 text-gray-600',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${className}`}>{children}</span>;
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white/80 p-6 text-center text-sm text-gray-500">
      {children}
    </div>
  );
}

function createFocusGroups(leads: Lead[], today: Date): FocusGroups {
  return {
    overdue: leads
      .filter((lead) => {
        const daysUntilFollowup = getFollowupAgeDays(lead, today);
        return daysUntilFollowup !== null && daysUntilFollowup > 0;
      })
      .sort((a, b) => compareFocusLeads('overdue', a, b, today)),
    dueToday: leads
      .filter((lead) => {
        const daysUntilFollowup = getFollowupAgeDays(lead, today);
        return daysUntilFollowup === 0;
      })
      .sort((a, b) => compareFocusLeads('dueToday', a, b, today)),
    warm: leads
      .filter((lead) => WARM_STATUSES.has(lead.status ?? ''))
      .sort((a, b) => compareFocusLeads('warm', a, b, today)),
    stale: leads
      .filter((lead) => {
        const updatedAgeDays = getUpdatedAgeDays(lead, today);
        return updatedAgeDays !== null && updatedAgeDays > 7;
      })
      .sort((a, b) => compareFocusLeads('stale', a, b, today)),
  };
}

function compareFocusLeads(section: FocusBucket, a: Lead, b: Lead, today: Date) {
  if (section === 'overdue') {
    const followupCompare = compareNullableNumberAsc(
      getDateStamp(a.next_followup),
      getDateStamp(b.next_followup),
    );

    if (followupCompare !== 0) {
      return followupCompare;
    }

    const warmCompare = compareNullableNumberAsc(getWarmPriority(a.status), getWarmPriority(b.status));

    if (warmCompare !== 0) {
      return warmCompare;
    }

    const touchesCompare = compareNullableNumberDesc(getTouchesCount(a), getTouchesCount(b));

    if (touchesCompare !== 0) {
      return touchesCompare;
    }

    const updatedCompare = compareNullableNumberDesc(
      getUpdatedAgeDays(a, today),
      getUpdatedAgeDays(b, today),
    );

    if (updatedCompare !== 0) {
      return updatedCompare;
    }

    return getLeadName(a).localeCompare(getLeadName(b));
  }

  if (section === 'dueToday') {
    const warmCompare = compareNullableNumberAsc(getWarmPriority(a.status), getWarmPriority(b.status));

    if (warmCompare !== 0) {
      return warmCompare;
    }

    const touchesCompare = compareNullableNumberDesc(getTouchesCount(a), getTouchesCount(b));

    if (touchesCompare !== 0) {
      return touchesCompare;
    }

    const updatedCompare = compareNullableNumberDesc(
      getUpdatedAgeDays(a, today),
      getUpdatedAgeDays(b, today),
    );

    if (updatedCompare !== 0) {
      return updatedCompare;
    }

    return getLeadName(a).localeCompare(getLeadName(b));
  }

  if (section === 'warm') {
    const statusCompare = compareNullableNumberAsc(
      getStatusPriority(a.status),
      getStatusPriority(b.status),
    );

    if (statusCompare !== 0) {
      return statusCompare;
    }

    const followupBucketCompare = compareNullableNumberAsc(
      getFollowupUrgencyBucket(a, today),
      getFollowupUrgencyBucket(b, today),
    );

    if (followupBucketCompare !== 0) {
      return followupBucketCompare;
    }

    const followupCompare = compareNullableNumberAsc(
      getDateStamp(a.next_followup),
      getDateStamp(b.next_followup),
    );

    if (followupCompare !== 0) {
      return followupCompare;
    }

    const touchesCompare = compareNullableNumberDesc(getTouchesCount(a), getTouchesCount(b));

    if (touchesCompare !== 0) {
      return touchesCompare;
    }

    return getLeadName(a).localeCompare(getLeadName(b));
  }

  const updatedCompare = compareNullableNumberDesc(getUpdatedAgeDays(a, today), getUpdatedAgeDays(b, today));

  if (updatedCompare !== 0) {
    return updatedCompare;
  }

  const warmCompare = compareNullableNumberAsc(getWarmPriority(a.status), getWarmPriority(b.status));

  if (warmCompare !== 0) {
    return warmCompare;
  }

  const followupBucketCompare = compareNullableNumberAsc(
    getFollowupUrgencyBucket(a, today),
    getFollowupUrgencyBucket(b, today),
  );

  if (followupBucketCompare !== 0) {
    return followupBucketCompare;
  }

  const followupCompare = compareNullableNumberAsc(
    getDateStamp(a.next_followup),
    getDateStamp(b.next_followup),
  );

  if (followupCompare !== 0) {
    return followupCompare;
  }

  return getLeadName(a).localeCompare(getLeadName(b));
}

function isActiveLead(status?: string) {
  return !CLOSED_STATUSES.has(status ?? '');
}

function getLeadName(lead: Lead) {
  const displayName = lead.name?.trim();

  if (displayName) {
    return displayName;
  }

  const assembledName = [lead.first_name, lead.last_name]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(' ');

  if (assembledName) {
    return assembledName;
  }

  return lead.email?.trim() || 'Unnamed lead';
}

function getLeadSubtitle(lead: Lead) {
  const company = lead.company?.trim();
  const title = lead.title?.trim();
  const domain = lead.domain?.trim();

  if (company && title) {
    return `${company} / ${title}`;
  }

  return company || title || domain || 'No company details';
}

function getLeadKey(lead: Lead, fallback: string) {
  return String(lead.id ?? lead.email ?? `${getLeadName(lead)}-${fallback}`);
}

function getTouchesCount(lead: Lead) {
  return typeof lead.touches === 'number' && Number.isFinite(lead.touches) ? lead.touches : 0;
}

function getStatusDefinition(status?: string): StatusDefinition | { label: string; color: string } {
  const knownStatus = STATUSES.find((item) => item.key === status);

  if (knownStatus) {
    return knownStatus;
  }

  return {
    label: status ? toTitleCase(status) : 'Unknown',
    color: 'bg-gray-100 text-gray-700',
  };
}

function getStatusPriority(status?: string) {
  return STATUS_PRIORITY[status ?? ''] ?? 99;
}

function getWarmPriority(status?: string) {
  if (status === 'meeting') {
    return 0;
  }

  if (status === 'replied') {
    return 1;
  }

  return 2;
}

function getFocusPriorityLabel(section: FocusBucket, lead: Lead, today: Date) {
  if (section === 'overdue') {
    const overdueDays = getFollowupAgeDays(lead, today);
    return overdueDays && overdueDays > 0 ? `${overdueDays}d overdue` : 'Overdue';
  }

  if (section === 'dueToday') {
    return 'Due today';
  }

  if (section === 'warm') {
    return lead.status === 'meeting' ? 'Meeting stage' : 'Warm reply';
  }

  const staleDays = getUpdatedAgeDays(lead, today);
  return staleDays && staleDays > 0 ? `${staleDays}d stale` : 'Stale';
}

function getFocusPillClass(section: FocusBucket) {
  if (section === 'overdue') {
    return 'bg-red-100 text-red-700';
  }

  if (section === 'dueToday') {
    return 'bg-amber-100 text-amber-700';
  }

  if (section === 'warm') {
    return 'bg-emerald-100 text-emerald-700';
  }

  return 'bg-slate-200 text-slate-700';
}

function getFollowupUrgencyBucket(lead: Lead, today: Date) {
  const followupDays = getFollowupAgeDays(lead, today);

  if (followupDays === null) {
    return 3;
  }

  if (followupDays > 0) {
    return 0;
  }

  if (followupDays === 0) {
    return 1;
  }

  return 2;
}

function getFollowupAgeDays(lead: Lead, today: Date) {
  const followup = parseLeadDate(lead.next_followup);

  if (!followup) {
    return null;
  }

  return Math.floor((startOfDay(today).getTime() - startOfDay(followup).getTime()) / MS_PER_DAY);
}

function getUpdatedAgeDays(lead: Lead, today: Date) {
  const updated = parseLeadDate(lead.updated);

  if (!updated) {
    return null;
  }

  return Math.floor((startOfDay(today).getTime() - startOfDay(updated).getTime()) / MS_PER_DAY);
}

function parseLeadDate(value?: string | null) {
  if (!value) {
    return null;
  }

  const trimmedValue = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmedValue);

  if (match) {
    const [, year, month, day] = match;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const parsedDate = new Date(trimmedValue);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function getDateStamp(value?: string | null) {
  const date = parseLeadDate(value);
  return date ? startOfDay(date).getTime() : null;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateLabel(value?: string | null) {
  const date = parseLeadDate(value);

  if (!date) {
    return '—';
  }

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function formatDateHeading(value?: string | null) {
  const date = parseLeadDate(value);

  if (!date) {
    return 'Unknown date';
  }

  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(value?: string) {
  if (!value) {
    return 'Unavailable';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Unavailable';
  }

  return date.toLocaleString();
}

function formatAgeLabel(days: number) {
  if (days <= 0) {
    return 'today';
  }

  if (days === 1) {
    return '1 day ago';
  }

  return `${days} days ago`;
}

function compareNullableNumberAsc(a: number | null, b: number | null) {
  if (a === null && b === null) {
    return 0;
  }

  if (a === null) {
    return 1;
  }

  if (b === null) {
    return -1;
  }

  return a - b;
}

function compareNullableNumberDesc(a: number | null, b: number | null) {
  if (a === null && b === null) {
    return 0;
  }

  if (a === null) {
    return 1;
  }

  if (b === null) {
    return -1;
  }

  return b - a;
}

function toTitleCase(value: string) {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
