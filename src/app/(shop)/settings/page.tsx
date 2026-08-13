'use client';

import {
  Building2,
  ChevronDown,
  DollarSign,
  Info,
  MessageSquare,
  Ruler,
  Warehouse,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageHeader, SectionTitle, StatTile } from '@/components/shared/Chrome';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TextInput } from '@/components/ui/Field';
import { Tabs } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';
import {
  INSPECTION_TYPE_LABELS,
  INSPECTION_TYPE_SHORT,
  UNIT_TYPE_LABELS,
} from '@/lib/constants';
import { money, percent, phone, pluralize } from '@/lib/format';
import { useDemo } from '@/lib/store';
import type { InspectionTemplateItem } from '@/lib/types';

const TABS = [
  { id: 'profile', label: 'Shop Profile' },
  { id: 'rates', label: 'Labor Rates' },
  { id: 'inspections', label: 'Inspection Templates' },
  { id: 'messages', label: 'Message Templates' },
  { id: 'bays', label: 'Bays' },
];

const BAY_TYPE_LABELS: Record<'standard' | 'heavy' | 'mobile', string> = {
  standard: 'Standard',
  heavy: 'Heavy Duty',
  mobile: 'Mobile Unit',
};

export default function SettingsPage() {
  const settings = useDemo((s) => s.settings);
  const templates = useDemo((s) => s.templates);
  const messageTemplates = useDemo((s) => s.messageTemplates);
  const bays = useDemo((s) => s.bays);
  const jobs = useDemo((s) => s.jobs);

  const [tab, setTab] = useState('profile');
  const [openTemplateId, setOpenTemplateId] = useState<string | null>(null);

  const tabs = useMemo(
    () =>
      TABS.map((item) => ({
        ...item,
        count:
          item.id === 'inspections'
            ? templates.length
            : item.id === 'messages'
              ? messageTemplates.length
              : item.id === 'bays'
                ? bays.length
                : undefined,
      })),
    [templates.length, messageTemplates.length, bays.length],
  );

  const jobsPerBay = useMemo(() => {
    const map = new Map<string, number>();
    jobs.forEach((job) => {
      if (!job.bayId) return;
      map.set(job.bayId, (map.get(job.bayId) ?? 0) + 1);
    });
    return map;
  }, [jobs]);

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Shop configuration behind every screen in the system"
      />

      <div className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
        <Info className="mt-0.5 size-4 shrink-0" />
        <p>
          These are LTEK&rsquo;s live configuration values, shown read-only.
          Editing settings is not wired up in this prototype — every field below
          reads from the same data the rest of the app runs on.
        </p>
      </div>

      <Tabs tabs={tabs} active={tab} onChange={setTab} className="mb-5" />

      {/* Shop profile ------------------------------------------------ */}
      {tab === 'profile' ? (
        <Card>
          <CardHeader
            title="Shop profile"
            subtitle="Name, address and contact details used on estimates, invoices and the customer portal"
            icon={<Building2 className="size-4" />}
          />
          <CardBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput label="Shop name" value={settings.name} disabled readOnly />
            <TextInput label="Tagline" value={settings.tagline} disabled readOnly />
            <TextInput
              label="Street address"
              value={settings.address.line1}
              disabled
              readOnly
            />
            <TextInput
              label="City, state, ZIP"
              value={`${settings.address.city}, ${settings.address.state} ${settings.address.zip}`}
              disabled
              readOnly
            />
            <TextInput
              label="Phone"
              value={phone(settings.phone)}
              disabled
              readOnly
            />
            <TextInput label="Email" value={settings.email} disabled readOnly />
            <TextInput
              label="Website"
              value={settings.website}
              disabled
              readOnly
            />
            <TextInput
              label="Hours"
              value={settings.hours}
              hint="Front counter hours"
              disabled
              readOnly
            />
          </CardBody>
        </Card>
      ) : null}

      {/* Labor rates ------------------------------------------------- */}
      {tab === 'rates' ? (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Labor rates and tax"
              subtitle="Applied to every estimate line the shop writes"
              icon={<DollarSign className="size-4" />}
            />
            <CardBody className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <TextInput
                label="Diagnostic rate"
                value={`${money(settings.laborRates.diagnostic)} / hr`}
                hint="OEM software time"
                disabled
                readOnly
              />
              <TextInput
                label="Repair rate"
                value={`${money(settings.laborRates.repair)} / hr`}
                hint="In shop"
                disabled
                readOnly
              />
              <TextInput
                label="Mobile rate"
                value={`${money(settings.laborRates.mobile)} / hr`}
                hint="Roadside and yard calls"
                disabled
                readOnly
              />
              <TextInput
                label="Sales tax"
                value={percent(settings.taxRate * 100, 3)}
                hint="San Diego County"
                disabled
                readOnly
              />
            </CardBody>
          </Card>

          <div>
            <SectionTitle>LTEK&rsquo;s published promises</SectionTitle>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatTile
                label="Diagnostic SLA"
                value={`${settings.diagnosticSLAMinutes} min`}
                hint="Findings in the customer's hands within the hour"
                icon={<Ruler className="size-4" />}
                tone="success"
              />
              <StatTile
                label="Turnaround SLA"
                value={`${settings.turnaroundSLAHours} hrs`}
                hint="Target downtime on common repairs"
                icon={<Ruler className="size-4" />}
                tone="success"
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Both figures drive live measurement elsewhere in the system — the
              diagnostic timer on the technician app, the downtime clock on every
              job card, and the SLA columns on Reports.
            </p>
          </div>
        </div>
      ) : null}

      {/* Inspection templates ---------------------------------------- */}
      {tab === 'inspections' ? (
        <div className="space-y-3">
          {templates.map((template) => {
            const itemCount = template.sections.reduce(
              (sum, section) => sum + section.items.length,
              0,
            );
            const expanded = openTemplateId === template.id;

            return (
              <Card key={template.id}>
                <button
                  type="button"
                  onClick={() =>
                    setOpenTemplateId(expanded ? null : template.id)
                  }
                  className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {template.name}
                      </h3>
                      <Badge size="sm">
                        {INSPECTION_TYPE_SHORT[template.type]}
                      </Badge>
                      {template.producesComplianceRecord ? (
                        <Badge
                          tone="bg-ltek-50 text-ltek-800 ring-ltek-200"
                          size="sm"
                        >
                          Produces compliance record
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {INSPECTION_TYPE_LABELS[template.type]} ·{' '}
                      {template.sections.length}{' '}
                      {pluralize(template.sections.length, 'section')} ·{' '}
                      {itemCount} {pluralize(itemCount, 'item')}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Applies to{' '}
                      {template.appliesTo
                        .map((type) => UNIT_TYPE_LABELS[type])
                        .join(', ')}
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      'mt-1 size-5 shrink-0 text-slate-400 transition-transform',
                      expanded && 'rotate-180',
                    )}
                  />
                </button>

                {expanded ? (
                  <div className="border-t border-slate-200 px-5 py-4">
                    <div className="space-y-4">
                      {template.sections.map((section) => (
                        <div key={section.id}>
                          <SectionTitle>
                            {section.name} · {section.items.length}{' '}
                            {pluralize(section.items.length, 'item')}
                          </SectionTitle>
                          <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
                            {section.items.map((item) => (
                              <li
                                key={item.id}
                                className="flex items-start justify-between gap-3 px-3 py-2"
                              >
                                <span className="text-sm text-slate-700">
                                  {item.label}
                                </span>
                                <span className="flex shrink-0 items-center gap-1.5">
                                  {item.measurement ? (
                                    <Badge
                                      tone="bg-slate-100 text-slate-700 ring-slate-200"
                                      size="sm"
                                    >
                                      {measurementSpec(item)}
                                    </Badge>
                                  ) : null}
                                  {item.requiresPhotoWhenFailed ? (
                                    <Badge
                                      tone="bg-amber-50 text-amber-800 ring-amber-200"
                                      size="sm"
                                    >
                                      Photo on fail
                                    </Badge>
                                  ) : null}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* Message templates ------------------------------------------- */}
      {tab === 'messages' ? (
        <Card>
          <CardHeader
            title="Message templates"
            subtitle="Pre-written updates the advisors send from the Messages screen"
            icon={<MessageSquare className="size-4" />}
          />
          <ul className="divide-y divide-slate-100">
            {messageTemplates.map((template) => (
              <li key={template.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {template.name}
                  </p>
                  <Badge
                    tone={
                      template.channel === 'sms'
                        ? 'bg-ltek-50 text-ltek-800 ring-ltek-200'
                        : 'bg-blue-50 text-blue-700 ring-blue-200'
                    }
                    size="sm"
                  >
                    {template.channel === 'sms' ? 'SMS' : 'Email'}
                  </Badge>
                </div>
                <p className="mt-1.5 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-200">
                  {template.body}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {/* Bays --------------------------------------------------------- */}
      {tab === 'bays' ? (
        <Card>
          <CardHeader
            title="Bays"
            subtitle="Where work physically happens — used by the schedule and the job board"
            icon={<Warehouse className="size-4" />}
          />
          <CardBody className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {bays.map((bay) => (
              <div
                key={bay.id}
                className="rounded-lg border border-slate-200 px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {bay.name}
                  </p>
                  <Badge
                    tone={
                      bay.type === 'heavy'
                        ? 'bg-ltek-50 text-ltek-800 ring-ltek-200'
                        : bay.type === 'mobile'
                          ? 'bg-violet-50 text-violet-700 ring-violet-200'
                          : 'bg-slate-100 text-slate-700 ring-slate-200'
                    }
                    size="sm"
                  >
                    {BAY_TYPE_LABELS[bay.type]}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {jobsPerBay.get(bay.id) ?? 0} jobs routed through this bay in
                  the dataset
                </p>
              </div>
            ))}
          </CardBody>
        </Card>
      ) : null}

    </div>
  );
}

function measurementSpec(item: InspectionTemplateItem): string {
  const measurement = item.measurement;
  if (!measurement) return '';
  const { unit, min, max } = measurement;
  if (min !== undefined && max !== undefined)
    return `${min}–${max} ${unit}`;
  if (min !== undefined) return `min ${min} ${unit}`;
  if (max !== undefined) return `max ${max} ${unit}`;
  return unit;
}
