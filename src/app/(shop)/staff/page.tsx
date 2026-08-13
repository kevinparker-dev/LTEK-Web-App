'use client';

import { ArrowRight, CalendarDays, Mail, Phone } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Avatar,
  DetailRow,
  PageHeader,
  SectionTitle,
} from '@/components/shared/Chrome';
import { DiagnosticSLA, JobStatusBadge } from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { DIAGNOSTIC_TOOL_LABELS, STAFF_ROLE_LABELS } from '@/lib/constants';
import { diagnosticMinutes, phone, shortDate } from '@/lib/format';
import { closedJobs, openJobs } from '@/lib/metrics';
import { indexById, useDemo } from '@/lib/store';
import type { Job, StaffMember } from '@/lib/types';

interface StaffStats {
  member: StaffMember;
  openJobs: Job[];
  completedJobs: number;
  avgDiagnosticMinutes: number | null;
  sessions: number;
}

export default function StaffPage() {
  const staff = useDemo((s) => s.staff);
  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const sessions = useDemo((s) => s.diagnosticSessions);
  const settings = useDemo((s) => s.settings);

  const [openId, setOpenId] = useState<string | null>(null);

  const unitIndex = useMemo(() => indexById(units), [units]);
  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);

  const stats = useMemo<StaffStats[]>(() => {
    const open = openJobs(jobs);
    const closed = closedJobs(jobs);

    return staff.map((member) => {
      const isTech = member.role === 'technician' || member.role === 'owner';
      const assigned = (job: Job) =>
        isTech
          ? job.assignedTechIds.includes(member.id)
          : job.advisorId === member.id;

      const memberSessions = sessions.filter(
        (session) => session.techId === member.id && session.completedAt,
      );
      const avg =
        memberSessions.length === 0
          ? null
          : Math.round(
              memberSessions.reduce(
                (sum, session) =>
                  sum +
                  diagnosticMinutes(session.startedAt, session.completedAt),
                0,
              ) / memberSessions.length,
            );

      return {
        member,
        openJobs: open.filter(assigned),
        completedJobs: closed.filter(assigned).length,
        avgDiagnosticMinutes: avg,
        sessions: memberSessions.length,
      };
    });
  }, [staff, jobs, sessions]);

  const technicians = stats.filter(
    (row) => row.member.role === 'technician' || row.member.role === 'owner',
  );
  const office = stats.filter(
    (row) =>
      row.member.role === 'service_advisor' || row.member.role === 'manager',
  );

  const active = useMemo(
    () => stats.find((row) => row.member.id === openId) ?? null,
    [stats, openId],
  );

  return (
    <div>
      <PageHeader
        title="Staff"
        subtitle={`${staff.length} people · ${technicians.length} on the floor, ${office.length} front of house`}
      />

      <SectionTitle>
        Technicians &amp; diagnostic staff
      </SectionTitle>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {technicians.map((row) => (
          <StaffCard
            key={row.member.id}
            row={row}
            targetMinutes={settings.diagnosticSLAMinutes}
            onOpen={() => setOpenId(row.member.id)}
          />
        ))}
      </div>

      <div className="mt-8">
        <SectionTitle>Service advisors &amp; management</SectionTitle>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {office.map((row) => (
            <StaffCard
              key={row.member.id}
              row={row}
              targetMinutes={settings.diagnosticSLAMinutes}
              onOpen={() => setOpenId(row.member.id)}
            />
          ))}
        </div>
      </div>

      <Modal
        open={active !== null}
        onClose={() => setOpenId(null)}
        size="lg"
        title={active?.member.name ?? 'Staff member'}
        subtitle={
          active
            ? `${STAFF_ROLE_LABELS[active.member.role]} · with LTEK since ${shortDate(active.member.hiredAt)}`
            : undefined
        }
      >
        {active ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <SectionTitle>Contact</SectionTitle>
                <dl>
                  <DetailRow label="Email" value={active.member.email} />
                  <DetailRow
                    label="Phone"
                    value={phone(active.member.phone)}
                  />
                  <DetailRow
                    label="Hired"
                    value={shortDate(active.member.hiredAt)}
                  />
                </dl>
              </div>
              <div>
                <SectionTitle>Diagnostic stats</SectionTitle>
                <dl>
                  <DetailRow
                    label="Jobs completed"
                    value={
                      <span className="tabular">{active.completedJobs}</span>
                    }
                  />
                  <DetailRow
                    label="Diagnostic sessions"
                    value={<span className="tabular">{active.sessions}</span>}
                  />
                  <DetailRow
                    label="Average diagnostic"
                    value={
                      active.avgDiagnosticMinutes === null ? (
                        <span className="text-slate-400">
                          No completed sessions
                        </span>
                      ) : (
                        <DiagnosticSLA
                          minutes={active.avgDiagnosticMinutes}
                          targetMinutes={settings.diagnosticSLAMinutes}
                        />
                      )
                    }
                  />
                </dl>
              </div>
            </div>

            {active.member.certifications.length > 0 ? (
              <div>
                <SectionTitle>Certifications</SectionTitle>
                <div className="flex flex-wrap gap-1.5">
                  {active.member.certifications.map((certification) => (
                    <Badge
                      key={certification}
                      tone="bg-ltek-50 text-ltek-800 ring-ltek-200"
                      size="sm"
                    >
                      {certification}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <SectionTitle>
                Open jobs ({active.openJobs.length})
              </SectionTitle>
              {active.openJobs.length === 0 ? (
                <div className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 ring-1 ring-slate-200">
                  Nothing open right now.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
                  {active.openJobs.map((job) => {
                    const unit = unitIndex.get(job.unitId);
                    const fleet = fleetIndex.get(job.fleetId);
                    return (
                      <li key={job.id}>
                        <Link
                          href={`/jobs/${job.id}`}
                          className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-slate-50"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900">
                              Unit {unit?.unitNumber ?? '—'} · {job.jobNumber}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {fleet?.name} · {job.complaint}
                            </p>
                          </div>
                          <JobStatusBadge status={job.status} size="sm" />
                          <ArrowRight className="size-4 shrink-0 text-slate-300" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function StaffCard({
  row,
  targetMinutes,
  onOpen,
}: {
  row: StaffStats;
  targetMinutes: number;
  onOpen: () => void;
}) {
  const { member } = row;
  const isTech = member.role === 'technician' || member.role === 'owner';

  return (
    <Card>
      <CardHeader
        title={member.name}
        subtitle={STAFF_ROLE_LABELS[member.role]}
        icon={<Avatar initials={member.initials} />}
        action={
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex items-center gap-1 text-sm font-medium text-ltek-700 hover:text-ltek-800"
          >
            Details
            <ArrowRight className="size-4" />
          </button>
        }
      />
      <CardBody className="space-y-3">
        <div className="space-y-1 text-sm text-slate-600">
          <p className="flex items-center gap-2">
            <Mail className="size-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{member.email}</span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="size-3.5 shrink-0 text-slate-400" />
            <span className="tabular">{phone(member.phone)}</span>
          </p>
          <p className="flex items-center gap-2">
            <CalendarDays className="size-3.5 shrink-0 text-slate-400" />
            <span>Hired {shortDate(member.hiredAt)}</span>
          </p>
        </div>

        {member.certifications.length > 0 ? (
          <div>
            <SectionTitle>Certifications</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {member.certifications.map((certification) => (
                <Badge key={certification} size="sm">
                  {certification}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}

        {member.specialties.length > 0 ? (
          <div>
            <SectionTitle>OEM software</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {member.specialties.map((tool) => (
                <Badge
                  key={tool}
                  tone="bg-ltek-50 text-ltek-800 ring-ltek-200"
                  size="sm"
                >
                  {DIAGNOSTIC_TOOL_LABELS[tool]}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              {isTech ? 'Open jobs' : 'Accounts in shop'}
            </p>
            <p className="tabular mt-0.5 text-lg font-semibold text-slate-900">
              {row.openJobs.length}
            </p>
            <p className="text-xs text-slate-500">
              {row.completedJobs} completed all time
            </p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Avg diagnostic
            </p>
            {row.avgDiagnosticMinutes === null ? (
              <p className="mt-0.5 text-sm text-slate-400">
                {isTech ? 'No sessions yet' : 'Not a diagnostic role'}
              </p>
            ) : (
              <div className="mt-1">
                <DiagnosticSLA
                  minutes={row.avgDiagnosticMinutes}
                  targetMinutes={targetMinutes}
                />
              </div>
            )}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
