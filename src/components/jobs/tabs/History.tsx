'use client';

import { History } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { JobStatusBadge } from '@/components/shared/Domain';
import { cn } from '@/lib/cn';
import { JOB_STATUS_CONFIG } from '@/lib/constants';
import { dateTime, relativeTime } from '@/lib/format';
import { byId, useDemo } from '@/lib/store';
import type { Job } from '@/lib/types';

export function HistoryTab({ job }: { job: Job }) {
  const staff = useDemo((s) => s.staff);
  const events = [...job.statusHistory].reverse();

  return (
    <Card>
      <CardHeader
        title="Status history"
        subtitle="Every step this job has moved through"
        icon={<History className="size-4" />}
      />
      <CardBody>
        <ol className="relative space-y-5 border-l border-slate-200 pl-6">
          {events.map((event, index) => {
            const person = byId(staff, event.byStaffId);
            return (
              <li key={`${event.status}-${event.at}-${index}`} className="relative">
                <span
                  className={cn(
                    'absolute top-1 -left-[1.79rem] size-3 rounded-full ring-4 ring-white',
                    JOB_STATUS_CONFIG[event.status].dot,
                  )}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <JobStatusBadge status={event.status} size="sm" />
                  <span className="text-xs text-slate-400">
                    {relativeTime(event.at)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {dateTime(event.at)}
                  {person ? ` · ${person.name}` : ''}
                </p>
                {event.note ? (
                  <p className="mt-0.5 text-sm text-slate-500">{event.note}</p>
                ) : null}
              </li>
            );
          })}
        </ol>
      </CardBody>
    </Card>
  );
}
