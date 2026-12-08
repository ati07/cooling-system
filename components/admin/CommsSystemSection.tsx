'use client';

import { useState } from 'react';
import { Mail, Shield, CheckCircle2, AlertCircle, Plus } from 'lucide-react';
import type {
  AuditLogRecord,
  CompanyRecord,
  EmailNotificationRecord,
  NotificationTemplateRecord,
  ReportScheduleRecord,
  RoleName,
} from '@/lib/types';
import { Button, Input, Select } from '@/components/ui/primitives';

export interface SafeUserItem {
  id: string;
  email: string;
  name: string;
  role: RoleName;
  companyIds: string[];
  isActive: boolean;
  lastLoginAt: string | null;
}

export function CommsSystemSection({
  tab,
  companies,
  effectiveCompanyId,
  emailNotifications,
  templates,
  reportSchedules,
  users,
  auditLogs,
  healthStatus,
  isSuperAdmin,
  onChanged,
}: {
  tab: 'communications' | 'reports' | 'users' | 'system';
  companies: CompanyRecord[];
  effectiveCompanyId: string;
  emailNotifications: EmailNotificationRecord[];
  templates: NotificationTemplateRecord[];
  reportSchedules: ReportScheduleRecord[];
  users: SafeUserItem[];
  auditLogs: AuditLogRecord[];
  healthStatus: {
    databaseMode: string;
    integrations: Record<string, boolean>;
  } | null;
  isSuperAdmin: boolean;
  onChanged: () => void;
}) {
  const targetCompanyId =
    effectiveCompanyId === 'all' ? companies[0]?.id || '' : effectiveCompanyId;

  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<RoleName>('manager');
  const [schedEmail, setSchedEmail] = useState('');
  const [schedFreq, setSchedFreq] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [msg, setMsg] = useState('');

  async function addStaffUser(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'user',
        action: 'create',
        companyId: targetCompanyId,
        payload: {
          email: newUserEmail,
          name: newUserName,
          password: newUserPassword,
          role: newUserRole,
          companyIds: [targetCompanyId],
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || 'Could not add user');
      return;
    }
    setNewUserEmail('');
    setNewUserName('');
    setNewUserPassword('');
    setMsg('Staff account created');
    onChanged();
  }

  async function addReportSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!schedEmail) return;
    await fetch('/api/admin/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'report_schedule',
        action: 'create',
        companyId: targetCompanyId,
        payload: {
          reportType: 'Leads & Conversion Summary',
          frequency: schedFreq,
          recipientEmail: schedEmail,
          format: 'pdf',
        },
      }),
    });
    setSchedEmail('');
    onChanged();
  }

  if (tab === 'communications') {
    return (
      <div className="space-y-6">
        <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" /> Email Notification Log
            </h3>
            <span className="text-xs text-[#7D8796]">
              Provider: {healthStatus?.integrations?.resendEmail ? 'Resend Active' : 'Queued (Set RESEND_API_KEY)'}
            </span>
          </div>
          <div className="divide-y divide-white/6">
            {emailNotifications.slice(0, 20).map((n) => (
              <div key={n.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-medium text-white">{n.subject}</p>
                  <p className="text-[#A1AAB8]">
                    To: {n.recipient} · {n.errorMessage || 'Delivered'}
                  </p>
                </div>
                <span className="font-mono text-[#22D3EE]">{n.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Notification Templates</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((t) => (
              <div key={t.id} className="rounded-lg bg-[#121722] border border-white/8 p-4 space-y-2 text-xs">
                <p className="font-mono text-[#22D3EE]">{t.eventKey}</p>
                <p className="font-medium text-white">{t.subject}</p>
                <pre className="text-[11px] text-[#A1AAB8] whitespace-pre-wrap">{t.bodyTemplate}</pre>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'reports') {
    return (
      <div className="space-y-6">
        <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Download Instant Reports</h3>
          <div className="flex flex-wrap gap-3">
            {(['csv', 'xlsx', 'pdf'] as const).map((fmt) => (
              <a
                key={fmt}
                href={`/api/admin/export?type=leads&format=${fmt}&companyId=${encodeURIComponent(effectiveCompanyId)}`}
                className="inline-flex items-center h-9 px-4 rounded-lg bg-[#121722] border border-white/10 text-xs font-medium text-white hover:border-[#3B82F6]"
              >
                Download Leads ({fmt.toUpperCase()})
              </a>
            ))}
            {(['csv', 'xlsx', 'pdf'] as const).map((fmt) => (
              <a
                key={`act-${fmt}`}
                href={`/api/admin/export?type=activity&format=${fmt}&companyId=${encodeURIComponent(effectiveCompanyId)}`}
                className="inline-flex items-center h-9 px-4 rounded-lg bg-[#121722] border border-white/10 text-xs font-medium text-white hover:border-[#22D3EE]"
              >
                Download Activity ({fmt.toUpperCase()})
              </a>
            ))}
            {(['csv', 'xlsx', 'pdf'] as const).map((fmt) => (
              <a
                key={`seo-${fmt}`}
                href={`/api/admin/export?type=seo_pages&format=${fmt}&companyId=${encodeURIComponent(effectiveCompanyId)}`}
                className="inline-flex items-center h-9 px-4 rounded-lg bg-[#121722] border border-white/10 text-xs font-medium text-white hover:border-emerald-400"
              >
                Download SEO Pages ({fmt.toUpperCase()})
              </a>
            ))}
            {(['csv', 'xlsx', 'pdf'] as const).map((fmt) => (
              <a
                key={`kw-${fmt}`}
                href={`/api/admin/export?type=seo_keywords&format=${fmt}&companyId=${encodeURIComponent(effectiveCompanyId)}`}
                className="inline-flex items-center h-9 px-4 rounded-lg bg-[#121722] border border-white/10 text-xs font-medium text-white hover:border-[#22D3EE]"
              >
                Download Keywords ({fmt.toUpperCase()})
              </a>
            ))}
          </div>
        </div>

        <form onSubmit={addReportSchedule} className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Scheduled Email Reports</h3>
          <div className="flex flex-wrap gap-3">
            <Input
              type="email"
              placeholder="Recipient Email *"
              value={schedEmail}
              onChange={(e) => setSchedEmail(e.target.value)}
              className="w-64"
              required
            />
            <Select
              value={schedFreq}
              onChange={(e) => setSchedFreq(e.target.value as 'daily' | 'weekly' | 'monthly')}
              className="w-36"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </Select>
            <Button type="submit">
              <Plus className="w-4 h-4" aria-hidden="true" /> Schedule Report
            </Button>
          </div>
          <div className="divide-y divide-white/6 pt-2">
            {reportSchedules.map((rs) => (
              <div key={rs.id} className="py-2.5 flex items-center justify-between text-xs">
                <span className="text-white">{rs.reportType} · {rs.frequency} ({rs.format.toUpperCase()})</span>
                <span className="text-[#A1AAB8]">{rs.recipientEmail}</span>
              </div>
            ))}
          </div>
        </form>
      </div>
    );
  }

  if (tab === 'users') {
    return (
      <div className="space-y-6">
        {isSuperAdmin && (
          <form onSubmit={addStaffUser} className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" /> Create Staff / Company Role
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Input
                placeholder="Full Name *"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                required
              />
              <Input
                type="email"
                placeholder="Email *"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                required
              />
              <Input
                type="password"
                placeholder="Password (min 8) *"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                minLength={8}
                required
              />
              <Select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as RoleName)}
              >
                <option value="company_admin">Company Admin</option>
                <option value="manager">Manager</option>
                <option value="seo_editor">SEO Editor</option>
                <option value="technician">Technician</option>
                <option value="viewer">Viewer</option>
              </Select>
            </div>
            <Button type="submit" size="sm">Create Staff User</Button>
            {msg && <p className="text-xs text-[#22D3EE]">{msg}</p>}
          </form>
        )}

        <div className="rounded-xl bg-[#171D29] border border-white/8 divide-y divide-white/6">
          {users.map((u) => (
            <div key={u.id} className="px-5 py-3 flex items-center justify-between text-xs">
              <div>
                <p className="font-medium text-white">{u.name} ({u.email})</p>
                <p className="text-[#7D8796]">Role: {u.role} · Companies: {u.companyIds.length}</p>
              </div>
              <span className="text-emerald-400">{u.isActive ? 'Active' : 'Disabled'}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // System & Integrations
  const integrationsList = [
    { key: 'neonDatabase', label: 'Neon Serverless PostgreSQL (DATABASE_URL)', configured: healthStatus?.integrations?.neonDatabase },
    { key: 'searchConsole', label: 'Google Search Console API (GOOGLE_SEARCH_CONSOLE_*)', configured: healthStatus?.integrations?.searchConsole },
    { key: 'googleMaps', label: 'Google Maps JavaScript API (NEXT_PUBLIC_GOOGLE_MAPS_API_KEY)', configured: healthStatus?.integrations?.googleMaps },
    { key: 'resendEmail', label: 'Resend Email Delivery (RESEND_API_KEY)', configured: healthStatus?.integrations?.resendEmail },
    { key: 'ga4', label: 'Google Analytics 4 (NEXT_PUBLIC_GA_MEASUREMENT_ID)', configured: healthStatus?.integrations?.ga4 },
    { key: 'gtm', label: 'Google Tag Manager (NEXT_PUBLIC_GTM_ID)', configured: healthStatus?.integrations?.gtm },
    { key: 'cloudinary', label: 'Cloudinary Media Storage (CLOUDINARY_CLOUD_NAME)', configured: healthStatus?.integrations?.cloudinary },
    { key: 'sentry', label: 'Sentry Error Monitoring (SENTRY_DSN)', configured: healthStatus?.integrations?.sentry },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-4">
        <h3 className="text-sm font-semibold text-white">Environment Integrations &amp; Persistence Mode</h3>
        <div className="divide-y divide-white/6">
          {integrationsList.map((item) => (
            <div key={item.key} className="py-3 flex items-center justify-between text-xs">
              <span className="text-[#CBD5E1]">{item.label}</span>
              {item.configured ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-400">
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" /> Ready (Set Env Key)
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-[#171D29] border border-white/8 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/8">
          <h3 className="text-sm font-semibold text-white">System Security &amp; Audit Logs</h3>
        </div>
        <div className="divide-y divide-white/6 max-h-80 overflow-y-auto">
          {auditLogs.map((a) => (
            <div key={a.id} className="px-5 py-2.5 flex items-center justify-between text-xs">
              <div>
                <span className="font-mono text-[#22D3EE]">{a.action}</span>
                <span className="text-[#A1AAB8]"> · {a.actorEmail} · {a.entityType}</span>
              </div>
              <span className="font-mono text-[#7D8796] tabular-nums">
                {new Date(a.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
