'use client';

import { useEffect, useState } from 'react';

interface Lead {
  id: number;
  name: string;
  first_name: string;
  last_name: string;
  title: string;
  company: string;
  domain: string;
  email: string;
  campaign: string;
  status: string;
  sequence_step: string;
  touches: number;
  touches_log: Array<{ date: string; type: string; note: string }>;
  next_followup: string;
  notes: string[];
  drafts: Array<{ date: string; template: string; subject: string; body: string }>;
  created: string;
  updated: string;
}

interface LeadsData {
  meta: { version: number; updated: string };
  leads: Lead[];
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
  { key: 'ghosted', label: 'Ghosted', color: 'bg-gray-100 text-gray-800' },
];

export default function Dashboard() {
  const [data, setData] = useState<LeadsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'pipeline' | 'list' | 'calendar'>('pipeline');
  const [selectedCampaign, setSelectedCampaign] = useState<string>('all');

  useEffect(() => {
    fetchLeads();
    const interval = setInterval(fetchLeads, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchLeads = async () => {
    try {
      const res = await fetch('/api/leads');
      const json = await res.json();
      setData(json);
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-red-600">Error loading leads</div>
      </div>
    );
  }

  const leads = data.leads || [];
  const campaigns = ['all', ...new Set(leads.map(l => l.campaign).filter(Boolean))];
  const filteredLeads = selectedCampaign === 'all' 
    ? leads 
    : leads.filter(l => l.campaign === selectedCampaign);

  // Stats
  const totalLeads = filteredLeads.length;
  const activeLeads = filteredLeads.filter(l => !['won', 'lost', 'ghosted'].includes(l.status)).length;
  const wonLeads = filteredLeads.filter(l => l.status === 'won').length;
  const totalTouches = filteredLeads.reduce((sum, l) => sum + (l.touches || 0), 0);
  const avgTouches = totalLeads > 0 ? (totalTouches / totalLeads).toFixed(1) : '0';

  // Due today
  const today = new Date().toISOString().split('T')[0];
  const dueToday = filteredLeads.filter(l => 
    l.next_followup === today && !['won', 'lost', 'ghosted'].includes(l.status)
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Outreach Dashboard</h1>
              <p className="mt-1 text-sm text-gray-500">
                Last updated: {new Date(data.meta.updated).toLocaleString()}
              </p>
            </div>
            <button
              onClick={fetchLeads}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Refresh
            </button>
          </div>

          {/* Stats */}
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Total Leads" value={totalLeads} />
            <StatCard label="Active" value={activeLeads} />
            <StatCard label="Won" value={wonLeads} color="text-green-600" />
            <StatCard label="Due Today" value={dueToday.length} color="text-orange-600" />
            <StatCard label="Avg Touches" value={avgTouches} />
          </div>

          {/* Filters */}
          <div className="mt-6 flex gap-4">
            <select
              value={selectedCampaign}
              onChange={(e) => setSelectedCampaign(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {campaigns.map(c => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Campaigns' : c}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              {['pipeline', 'list', 'calendar'].map(v => (
                <button
                  key={v}
                  onClick={() => setView(v as any)}
                  className={`px-4 py-2 rounded-lg transition ${
                    view === v
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {v.charAt(0).toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {view === 'pipeline' && <PipelineView leads={filteredLeads} />}
        {view === 'list' && <ListView leads={filteredLeads} />}
        {view === 'calendar' && <CalendarView leads={filteredLeads} />}
      </div>
    </div>
  );
}

function StatCard({ label, value, color = 'text-gray-900' }: { label: string; value: number | string; color?: string }) {
  return (
    <div className="bg-white overflow-hidden rounded-lg border border-gray-200">
      <div className="px-4 py-5 sm:p-6">
        <dt className="text-sm font-medium text-gray-500 truncate">{label}</dt>
        <dd className={`mt-1 text-3xl font-semibold ${color}`}>{value}</dd>
      </div>
    </div>
  );
}

function PipelineView({ leads }: { leads: Lead[] }) {
  const grouped = STATUSES.reduce((acc, status) => {
    acc[status.key] = leads.filter(l => l.status === status.key);
    return acc;
  }, {} as Record<string, Lead[]>);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      {STATUSES.map(status => (
        <div key={status.key} className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">{status.label}</h3>
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${status.color}`}>
              {grouped[status.key].length}
            </span>
          </div>
          <div className="space-y-2">
            {grouped[status.key].map(lead => (
              <LeadCard key={lead.id} lead={lead} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ListView({ leads }: { leads: Lead[] }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Company</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Touches</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Next Follow-up</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {leads.map(lead => {
            const status = STATUSES.find(s => s.key === lead.status);
            return (
              <tr key={lead.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {lead.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {lead.company || '—'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {lead.email || '—'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${status?.color}`}>
                    {status?.label}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {lead.touches || 0}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {lead.next_followup || '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CalendarView({ leads }: { leads: Lead[] }) {
  const today = new Date().toISOString().split('T')[0];
  const upcoming = leads
    .filter(l => l.next_followup && l.next_followup >= today && !['won', 'lost', 'ghosted'].includes(l.status))
    .sort((a, b) => a.next_followup.localeCompare(b.next_followup));

  const grouped = upcoming.reduce((acc, lead) => {
    if (!acc[lead.next_followup]) {
      acc[lead.next_followup] = [];
    }
    acc[lead.next_followup].push(lead);
    return acc;
  }, {} as Record<string, Lead[]>);

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([date, dateLeads]) => {
        const isToday = date === today;
        const isPast = date < today;
        return (
          <div key={date} className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-3">
              <h3 className={`font-semibold ${isToday ? 'text-orange-600' : isPast ? 'text-red-600' : 'text-gray-900'}`}>
                {date}
              </h3>
              {isToday && <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">TODAY</span>}
              {isPast && <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">OVERDUE</span>}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {dateLeads.map(lead => (
                <LeadCard key={lead.id} lead={lead} />
              ))}
            </div>
          </div>
        );
      })}
      {upcoming.length === 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-gray-500">
          No upcoming follow-ups scheduled
        </div>
      )}
    </div>
  );
}

function LeadCard({ lead }: { lead: Lead }) {
  const status = STATUSES.find(s => s.key === lead.status);
  return (
    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 hover:border-blue-300 transition">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{lead.name}</p>
          <p className="text-xs text-gray-500 truncate">{lead.company}</p>
        </div>
        {lead.touches > 0 && (
          <span className="ml-2 text-xs text-gray-500">{lead.touches}×</span>
        )}
      </div>
      {lead.email && (
        <p className="mt-1 text-xs text-gray-500 truncate">{lead.email}</p>
      )}
      {lead.next_followup && (
        <p className="mt-1 text-xs text-gray-400">Next: {lead.next_followup}</p>
      )}
    </div>
  );
}
