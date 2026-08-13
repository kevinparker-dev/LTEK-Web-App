'use client';

import { Activity, CheckCircle2, Stethoscope, Wrench } from 'lucide-react';
import { EmptyState, SectionTitle } from '@/components/shared/Chrome';
import { DiagnosticSLA, FaultCodeChip, PhotoGrid } from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { DIAGNOSTIC_TOOL_LABELS } from '@/lib/constants';
import { dateTime, diagnosticMinutes } from '@/lib/format';
import { byId, useDemo } from '@/lib/store';
import type { Job } from '@/lib/types';

export function DiagnosisTab({ job }: { job: Job }) {
  const sessions = useDemo((s) => s.diagnosticSessions);
  const staff = useDemo((s) => s.staff);
  const settings = useDemo((s) => s.settings);

  const session = sessions.find((item) => item.jobId === job.id);

  if (!session) {
    return (
      <Card>
        <EmptyState
          icon={<Stethoscope className="size-5" />}
          title="No diagnostic session on this job"
          description="This job was booked as scheduled service or inspection work, so no ECM diagnosis was required."
        />
      </Card>
    );
  }

  const tech = byId(staff, session.techId);
  const elapsed = diagnosticMinutes(session.startedAt, session.completedAt);
  const active = session.faultCodes.filter((code) => code.state === 'active');

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        {/* Fault codes ---------------------------------------------- */}
        <Card>
          <CardHeader
            title="Fault codes"
            subtitle={`${session.faultCodes.length} read from the ECM · ${active.length} active`}
            icon={<Activity className="size-4" />}
          />
          <CardBody className="space-y-3">
            {session.faultCodes.map((code) => (
              <div
                key={code.id}
                className={cn(
                  'rounded-lg border p-3',
                  code.severity === 'critical'
                    ? 'border-red-200 bg-red-50/50'
                    : code.severity === 'warning'
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-slate-200',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <FaultCodeChip reading={code} />
                  <div className="flex items-center gap-1.5">
                    <Badge size="sm">{code.source}</Badge>
                    <Badge size="sm">
                      {code.occurrences} {code.occurrences === 1 ? 'count' : 'counts'}
                    </Badge>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {code.description}
                </p>
              </div>
            ))}
          </CardBody>
        </Card>

        {/* Live data ------------------------------------------------- */}
        <Card>
          <CardHeader
            title="Live data"
            subtitle="Readings captured with the engine under load"
          />
          <CardBody className="space-y-2">
            {session.liveData.map((reading) => (
              <div
                key={reading.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {reading.parameter}
                  </p>
                  {reading.expectedRange ? (
                    <p className="text-xs text-slate-500">
                      Expected {reading.expectedRange}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={cn(
                      'tabular text-sm font-semibold',
                      reading.inRange ? 'text-slate-900' : 'text-red-600',
                    )}
                  >
                    {reading.value} {reading.unit}
                  </span>
                  <Badge
                    size="sm"
                    tone={
                      reading.inRange
                        ? 'bg-green-50 text-green-700 ring-green-200'
                        : 'bg-red-50 text-red-700 ring-red-200'
                    }
                  >
                    {reading.inRange ? 'In range' : 'Out of spec'}
                  </Badge>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>

        {/* Findings -------------------------------------------------- */}
        <Card>
          <CardHeader
            title="Findings"
            subtitle="Observations, root cause and recommendation"
            icon={<Wrench className="size-4" />}
          />
          <CardBody className="space-y-4">
            <div>
              <SectionTitle>Tests performed</SectionTitle>
              <ul className="space-y-1">
                {session.testsPerformed.map((test) => (
                  <li
                    key={test}
                    className="flex items-start gap-2 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ltek-600" />
                    {test}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <SectionTitle>Observations</SectionTitle>
              <p className="text-sm leading-relaxed text-slate-700">
                {session.observations}
              </p>
            </div>

            {session.rootCause ? (
              <div className="rounded-lg border-l-4 border-ltek-500 bg-ltek-50/60 p-3">
                <p className="text-xs font-semibold tracking-wide text-ltek-800 uppercase">
                  Root cause
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-800">
                  {session.rootCause}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 p-3">
                <p className="text-sm text-slate-500">
                  Diagnosis still in progress — root cause not yet determined.
                </p>
              </div>
            )}

            {session.recommendation ? (
              <div>
                <SectionTitle>Recommendation</SectionTitle>
                <p className="text-sm leading-relaxed text-slate-700">
                  {session.recommendation}
                </p>
              </div>
            ) : null}

            {session.noFaultFound ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="text-sm font-medium text-amber-900">
                  No fault found — “No Fix, No Fee” applies
                </p>
                <p className="mt-1 text-sm text-amber-800">
                  The diagnostic charge will be waived on the invoice.
                </p>
              </div>
            ) : null}

            {session.attachments.length > 0 ? (
              <div>
                <SectionTitle>Evidence</SectionTitle>
                <PhotoGrid attachments={session.attachments} />
              </div>
            ) : null}
          </CardBody>
        </Card>
      </div>

      {/* Side ------------------------------------------------------- */}
      <div className="space-y-5">
        <Card>
          <CardHeader title="Session" icon={<Stethoscope className="size-4" />} />
          <CardBody className="space-y-3">
            <div>
              <SectionTitle>Elapsed</SectionTitle>
              <DiagnosticSLA
                minutes={elapsed}
                targetMinutes={settings.diagnosticSLAMinutes}
              />
              <p className="mt-1.5 text-xs text-slate-500">
                {session.completedAt
                  ? 'Diagnosis complete'
                  : 'Still running — timer is live'}
              </p>
            </div>

            <div>
              <SectionTitle>Technician</SectionTitle>
              <p className="text-sm text-slate-800">{tech?.name ?? '—'}</p>
            </div>

            <div>
              <SectionTitle>Started</SectionTitle>
              <p className="text-sm text-slate-800">
                {dateTime(session.startedAt)}
              </p>
            </div>

            {session.completedAt ? (
              <div>
                <SectionTitle>Completed</SectionTitle>
                <p className="text-sm text-slate-800">
                  {dateTime(session.completedAt)}
                </p>
              </div>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Software used"
            subtitle="Factory OEM tools, not generic scanners"
          />
          <CardBody>
            <div className="flex flex-wrap gap-1.5">
              {session.toolsUsed.map((tool) => (
                <Badge key={tool} tone="bg-ltek-50 text-ltek-700 ring-ltek-200">
                  {DIAGNOSTIC_TOOL_LABELS[tool]}
                </Badge>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
