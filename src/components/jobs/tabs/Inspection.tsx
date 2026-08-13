'use client';

import { ClipboardCheck, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/shared/Chrome';
import { ConditionPill, PhotoGrid } from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { CONDITION_CONFIG, INSPECTION_TYPE_LABELS } from '@/lib/constants';
import { dateTime } from '@/lib/format';
import { inspectionSummary } from '@/lib/metrics';
import { byId, useDemo } from '@/lib/store';
import type { ItemCondition, Job } from '@/lib/types';

export function InspectionTab({ job }: { job: Job }) {
  const inspections = useDemo((s) => s.inspections);
  const templates = useDemo((s) => s.templates);
  const staff = useDemo((s) => s.staff);

  const jobInspections = useMemo(
    () => inspections.filter((item) => item.jobId === job.id),
    [inspections, job.id],
  );

  const [activeId, setActiveId] = useState<string | null>(
    jobInspections[0]?.id ?? null,
  );
  const [filter, setFilter] = useState<'all' | 'issues'>('all');

  const inspection =
    jobInspections.find((item) => item.id === activeId) ?? jobInspections[0];

  if (!inspection) {
    return (
      <Card>
        <EmptyState
          icon={<ClipboardCheck className="size-5" />}
          title="No inspection recorded"
          description="No walkaround or compliance inspection has been run on this job."
        />
      </Card>
    );
  }

  const template = byId(templates, inspection.templateId);
  const tech = byId(staff, inspection.techId);
  const summary = inspectionSummary(inspection);
  const resultByItem = new Map(
    inspection.results.map((result) => [result.itemId, result]),
  );

  return (
    <div className="space-y-5">
      {jobInspections.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {jobInspections.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition-colors',
                item.id === inspection.id
                  ? 'bg-ltek-50 text-ltek-700 ring-ltek-300'
                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
              )}
            >
              {INSPECTION_TYPE_LABELS[item.type]}
            </button>
          ))}
        </div>
      ) : null}

      {/* Summary ---------------------------------------------------- */}
      <Card>
        <CardHeader
          title={template?.name ?? INSPECTION_TYPE_LABELS[inspection.type]}
          subtitle={
            inspection.completedAt
              ? `Completed ${dateTime(inspection.completedAt)} by ${tech?.name ?? 'technician'}`
              : `In progress — started ${dateTime(inspection.startedAt)}`
          }
          icon={<ClipboardCheck className="size-4" />}
          action={
            template?.producesComplianceRecord ? (
              <Badge tone="bg-ltek-50 text-ltek-700 ring-ltek-200">
                <ShieldCheck className="size-3" />
                Compliance record
              </Badge>
            ) : null
          }
        />
        <CardBody>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <SummaryTile
              label="Pass"
              count={summary.pass}
              total={summary.total}
              condition="pass"
            />
            <SummaryTile
              label="Attention"
              count={summary.attention}
              total={summary.total}
              condition="attention"
            />
            <SummaryTile
              label="Fail"
              count={summary.fail}
              total={summary.total}
              condition="fail"
            />
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                Result
              </p>
              <p
                className={cn(
                  'mt-1 text-lg font-semibold',
                  inspection.overallResult === 'fail'
                    ? 'text-red-600'
                    : inspection.overallResult === 'pass'
                      ? 'text-green-700'
                      : 'text-slate-500',
                )}
              >
                {inspection.overallResult
                  ? inspection.overallResult === 'pass'
                    ? 'Passed'
                    : 'Failed'
                  : 'In progress'}
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-600">
            {summary.pass} of {summary.total} checkpoints passed. The items that
            passed are shown alongside the failures — that is what makes the
            findings credible to the customer.
          </p>
        </CardBody>
      </Card>

      {/* Filter ----------------------------------------------------- */}
      <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 sm:w-fit">
        {(['all', 'issues'] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              'flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors sm:flex-none',
              filter === value
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700',
            )}
          >
            {value === 'all'
              ? `All ${summary.total} checkpoints`
              : `Issues only (${summary.attention + summary.fail})`}
          </button>
        ))}
      </div>

      {/* Sections --------------------------------------------------- */}
      {template ? (
        <div className="space-y-4">
          {template.sections.map((section) => {
            const rows = section.items
              .map((item) => ({ item, result: resultByItem.get(item.id) }))
              .filter(({ result }) => {
                if (!result) return false;
                if (filter === 'all') return true;
                return result.condition === 'fail' || result.condition === 'attention';
              });

            if (rows.length === 0) return null;

            return (
              <Card key={section.id}>
                <CardHeader
                  title={section.name}
                  subtitle={`${rows.length} ${rows.length === 1 ? 'checkpoint' : 'checkpoints'}`}
                />
                <ul className="divide-y divide-slate-100">
                  {rows.map(({ item, result }) => {
                    if (!result) return null;
                    const outOfSpec =
                      item.measurement &&
                      result.measuredValue !== undefined &&
                      ((item.measurement.min !== undefined &&
                        result.measuredValue < item.measurement.min) ||
                        (item.measurement.max !== undefined &&
                          result.measuredValue > item.measurement.max));

                    return (
                      <li key={item.id} className="px-5 py-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-800">
                              {item.label}
                            </p>
                            {item.measurement ? (
                              <p className="mt-0.5 text-xs text-slate-500">
                                {result.measuredValue !== undefined ? (
                                  <span
                                    className={cn(
                                      'tabular font-medium',
                                      outOfSpec ? 'text-red-600' : 'text-slate-700',
                                    )}
                                  >
                                    {result.measuredValue} {item.measurement.unit}
                                  </span>
                                ) : (
                                  '—'
                                )}
                                <span className="ml-2">
                                  (spec{' '}
                                  {item.measurement.min !== undefined
                                    ? `min ${item.measurement.min}`
                                    : ''}
                                  {item.measurement.min !== undefined &&
                                  item.measurement.max !== undefined
                                    ? ', '
                                    : ''}
                                  {item.measurement.max !== undefined
                                    ? `max ${item.measurement.max}`
                                    : ''}{' '}
                                  {item.measurement.unit})
                                </span>
                              </p>
                            ) : null}
                            {result.note ? (
                              <p className="mt-1 text-sm text-slate-600">
                                {result.note}
                              </p>
                            ) : null}
                          </div>
                          <ConditionPill condition={result.condition} size="sm" />
                        </div>

                        {result.attachments.length > 0 ? (
                          <div className="mt-2.5">
                            <PhotoGrid attachments={result.attachments} size="sm" />
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function SummaryTile({
  label,
  count,
  total,
  condition,
}: {
  label: string;
  count: number;
  total: number;
  condition: ItemCondition;
}) {
  const config = CONDITION_CONFIG[condition];
  const pct = total === 0 ? 0 : Math.round((count / total) * 100);

  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="flex items-center gap-1.5">
        <span className={cn('size-2 rounded-full', config.dot)} />
        <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
          {label}
        </p>
      </div>
      <p className="tabular mt-1 text-lg font-semibold text-slate-900">{count}</p>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-100">
        <div
          className={cn('h-full rounded-full', config.dot)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
