'use client';

import { Hammer, Minus, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { Avatar, EmptyState } from '@/components/shared/Chrome';
import { WorkItemStatusBadge } from '@/components/shared/Domain';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { WORK_ITEM_STATUS_CONFIG } from '@/lib/constants';
import { dateTime } from '@/lib/format';
import { byId, useDemo } from '@/lib/store';
import type { Job, WorkItemStatus } from '@/lib/types';

const FLOW: WorkItemStatus[] = [
  'not_started',
  'in_progress',
  'blocked_parts',
  'complete',
];

export function WorkOrderTab({ job }: { job: Job }) {
  const workOrderItems = useDemo((s) => s.workOrderItems);
  const staff = useDemo((s) => s.staff);
  const setWorkItemStatus = useDemo((s) => s.setWorkItemStatus);
  const logWorkItemHours = useDemo((s) => s.logWorkItemHours);

  const items = useMemo(
    () => workOrderItems.filter((item) => item.jobId === job.id),
    [workOrderItems, job.id],
  );

  if (items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Hammer className="size-5" />}
          title="No work order yet"
          description="Approved estimate items become work order tasks the technician can act on."
        />
      </Card>
    );
  }

  const complete = items.filter((item) => item.status === 'complete').length;
  const totalHours = items.reduce((sum, item) => sum + item.hoursLogged, 0);

  return (
    <Card>
      <CardHeader
        title="Work order"
        subtitle={`${complete} of ${items.length} tasks complete · ${totalHours.toFixed(1)} hrs logged`}
        icon={<Hammer className="size-4" />}
      />
      <CardBody className="p-0">
        <ul className="divide-y divide-slate-100">
          {items.map((item) => {
            const tech = byId(staff, item.assignedTechId);
            return (
              <li key={item.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800">
                      {item.description}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      {tech ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Avatar initials={tech.initials} size="xs" />
                          {tech.name}
                        </span>
                      ) : (
                        <span>Unassigned</span>
                      )}
                      <span className="tabular">
                        {item.hoursLogged.toFixed(1)} hrs logged
                      </span>
                      {item.completedAt ? (
                        <span>Completed {dateTime(item.completedAt)}</span>
                      ) : null}
                    </div>
                  </div>
                  <WorkItemStatusBadge status={item.status} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5">
                    {FLOW.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setWorkItemStatus(item.id, status)}
                        className={cn(
                          'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                          item.status === status
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-700',
                        )}
                      >
                        {WORK_ITEM_STATUS_CONFIG[status].label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Minus className="size-3.5" />}
                      onClick={() => logWorkItemHours(item.id, -0.5)}
                      aria-label="Log half an hour less"
                    />
                    <span className="tabular px-1 text-xs text-slate-500">
                      0.5 hr
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Plus className="size-3.5" />}
                      onClick={() => logWorkItemHours(item.id, 0.5)}
                      aria-label="Log half an hour more"
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </CardBody>
    </Card>
  );
}
