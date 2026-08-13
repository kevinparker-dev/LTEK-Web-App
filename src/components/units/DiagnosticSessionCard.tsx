'use client';

import { Activity, Stethoscope } from 'lucide-react';
import Link from 'next/link';
import { Avatar, SectionTitle } from '@/components/shared/Chrome';
import { DiagnosticSLA, FaultCodeChip } from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { DIAGNOSTIC_TOOL_LABELS } from '@/lib/constants';
import { dateTime, diagnosticMinutes } from '@/lib/format';
import type { DiagnosticSession, Job, StaffMember } from '@/lib/types';

/**
 * One diagnostic session, presented the way LTEK sells it: the tools used, the
 * codes pulled off the ECM, the evidence, and the conclusion.
 */
export function DiagnosticSessionCard({
  session,
  job,
  tech,
  targetMinutes,
}: {
  session: DiagnosticSession;
  job?: Job;
  tech?: StaffMember;
  targetMinutes: number;
}) {
  const minutes = diagnosticMinutes(session.startedAt, session.completedAt);
  const outOfRange = session.liveData.filter((reading) => !reading.inRange);

  return (
    <Card>
      <CardHeader
        icon={<Stethoscope className="size-4" />}
        title={
          <span className="flex flex-wrap items-center gap-2">
            {dateTime(session.startedAt)}
            {job ? (
              <Link
                href={`/jobs/${job.id}`}
                className="tabular text-xs font-medium text-ltek-700 hover:text-ltek-800"
              >
                {job.jobNumber}
              </Link>
            ) : null}
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {tech ? (
              <span className="inline-flex items-center gap-1.5">
                <Avatar initials={tech.initials} size="xs" />
                {tech.name}
              </span>
            ) : (
              <span>Technician unassigned</span>
            )}
            <span className="text-slate-300">·</span>
            {session.toolsUsed.map((tool) => (
              <Badge
                key={tool}
                tone="bg-ltek-50 text-ltek-700 ring-ltek-200"
                size="sm"
              >
                {DIAGNOSTIC_TOOL_LABELS[tool]}
              </Badge>
            ))}
          </span>
        }
        action={
          session.completedAt ? (
            <DiagnosticSLA minutes={minutes} targetMinutes={targetMinutes} />
          ) : (
            <Badge
              tone="bg-teal-50 text-teal-700 ring-teal-200"
              dot="bg-teal-500"
              size="sm"
            >
              In progress
            </Badge>
          )
        }
      />

      <CardBody className="space-y-4">
        <div>
          <SectionTitle>Fault codes read</SectionTitle>
          {session.faultCodes.length === 0 ? (
            <p className="text-sm text-slate-500">
              No stored or active codes on the ECM.
            </p>
          ) : (
            <ul className="space-y-2">
              {session.faultCodes.map((code) => (
                <li
                  key={code.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1"
                >
                  <FaultCodeChip reading={code} />
                  <span className="text-sm text-slate-700">
                    {code.description}
                  </span>
                  <span className="tabular text-xs text-slate-400">
                    {code.source} · {code.occurrences}{' '}
                    {code.occurrences === 1 ? 'count' : 'counts'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {outOfRange.length > 0 ? (
          <div>
            <SectionTitle>Live data outside spec</SectionTitle>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {outOfRange.map((reading) => (
                <li
                  key={reading.id}
                  className="flex items-baseline justify-between gap-3 rounded-lg bg-amber-50 px-3 py-2"
                >
                  <span className="inline-flex items-center gap-1.5 text-sm text-amber-900">
                    <Activity className="size-3.5" aria-hidden />
                    {reading.parameter}
                  </span>
                  <span className="tabular shrink-0 text-right text-sm font-medium text-amber-900">
                    {reading.value} {reading.unit}
                    {reading.expectedRange ? (
                      <span className="block text-xs font-normal text-amber-700">
                        expected {reading.expectedRange}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {session.testsPerformed.length > 0 ? (
          <div>
            <SectionTitle>Tests performed</SectionTitle>
            <ul className="list-inside list-disc space-y-1 text-sm text-slate-600">
              {session.testsPerformed.map((test) => (
                <li key={test}>{test}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div
          className={cn(
            'rounded-lg px-4 py-3',
            session.rootCause ? 'bg-ltek-50' : 'bg-slate-50',
          )}
        >
          <SectionTitle>Root cause</SectionTitle>
          <p className="text-sm font-medium text-slate-900">
            {session.rootCause ??
              'Not yet determined — diagnosis is still in progress.'}
          </p>
          {session.recommendation ? (
            <p className="mt-2 text-sm text-slate-600">
              <span className="font-medium text-slate-700">Recommendation:</span>{' '}
              {session.recommendation}
            </p>
          ) : null}
          {session.noFaultFound ? (
            <p className="mt-2 text-sm font-medium text-emerald-700">
              No fault found — LTEK&apos;s No Fix, No Fee waiver applied.
            </p>
          ) : null}
        </div>

        {session.observations ? (
          <div>
            <SectionTitle>Technician observations</SectionTitle>
            <p className="text-sm text-slate-600">{session.observations}</p>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
