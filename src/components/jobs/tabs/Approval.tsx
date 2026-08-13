'use client';

import { PenLine, ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { DetailRow, EmptyState, SectionTitle } from '@/components/shared/Chrome';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { CONTACT_ROLE_LABELS, LINE_KIND_LABELS } from '@/lib/constants';
import { dateTime, money } from '@/lib/format';
import { byId, useDemo } from '@/lib/store';
import type { Job } from '@/lib/types';

export function ApprovalTab({ job }: { job: Job }) {
  const approvals = useDemo((s) => s.approvals);
  const estimates = useDemo((s) => s.estimates);
  const contacts = useDemo((s) => s.contacts);

  const approval = approvals.find((item) => item.jobId === job.id);
  const estimate = estimates.find((item) => item.jobId === job.id);

  if (!approval) {
    return (
      <Card>
        <EmptyState
          icon={<PenLine className="size-5" />}
          title="No decision recorded yet"
          description="Once the customer reviews the estimate and signs, the full record appears here."
          action={
            <Link
              href={`/approve/${job.id}`}
              target="_blank"
              className="inline-flex h-10 items-center rounded-lg bg-ltek-600 px-4 text-sm font-medium text-white hover:bg-ltek-700"
            >
              Open the customer&apos;s approval page
            </Link>
          }
        />
      </Card>
    );
  }

  const contact = byId(contacts, approval.contactId);
  const lineById = new Map(estimate?.lines.map((line) => [line.id, line]) ?? []);
  const approved = approval.decisions.filter((d) => d.decision === 'approved');
  const declined = approval.decisions.filter((d) => d.decision === 'declined');

  const declinedTotal = declined.reduce(
    (sum, d) => sum + (lineById.get(d.lineId)?.total ?? 0),
    0,
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Card>
          <CardHeader
            title="Line-by-line decision"
            subtitle={`${approved.length} approved · ${declined.length} declined`}
            icon={<ShieldCheck className="size-4" />}
          />
          <ul className="divide-y divide-slate-100">
            {approval.decisions.map((decision) => {
              const line = lineById.get(decision.lineId);
              if (!line) return null;
              return (
                <li
                  key={decision.lineId}
                  className="flex items-start justify-between gap-4 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">
                      {line.description}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {LINE_KIND_LABELS[line.kind]} ·{' '}
                      {line.category === 'recommended' ? 'Recommended' : 'Optional'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="tabular text-sm font-medium text-slate-900">
                      {money(line.total)}
                    </p>
                    <span
                      className={cn(
                        'mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
                        decision.decision === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                          : 'bg-red-50 text-red-700 ring-red-200',
                      )}
                    >
                      {decision.decision === 'approved' ? 'Approved' : 'Declined'}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>

        {declined.length > 0 ? (
          <Card>
            <CardHeader
              title="Declined work"
              subtitle="Kept on the unit's record and re-offered at the next visit"
            />
            <CardBody>
              <p className="text-sm text-slate-600">
                The customer declined {declined.length}{' '}
                {declined.length === 1 ? 'item' : 'items'} worth{' '}
                <span className="tabular font-semibold text-slate-900">
                  {money(declinedTotal)}
                </span>
                . Nothing is deleted — these findings stay on the unit&apos;s history
                so they resurface as recommendations next time it comes in.
              </p>
            </CardBody>
          </Card>
        ) : null}
      </div>

      <div className="space-y-5">
        <Card>
          <CardHeader title="Signature" icon={<PenLine className="size-4" />} />
          <CardBody>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              {approval.signature.method === 'drawn' ||
              approval.signature.method === 'uploaded' ? (
                approval.signature.value.startsWith('data:') ? (
                  <Image
                    src={approval.signature.value}
                    alt="Customer signature"
                    width={280}
                    height={80}
                    className="h-16 w-full object-contain"
                    unoptimized
                  />
                ) : (
                  <p
                    className="text-center text-2xl text-slate-800"
                    style={{ fontFamily: 'cursive' }}
                  >
                    {approval.signature.signedName}
                  </p>
                )
              ) : (
                <p
                  className="text-center text-2xl text-slate-800"
                  style={{ fontFamily: 'cursive' }}
                >
                  {approval.signature.signedName}
                </p>
              )}
            </div>

            <dl className="mt-3">
              <DetailRow label="Signed by" value={approval.signature.signedName} />
              <DetailRow
                label="Role"
                value={contact ? CONTACT_ROLE_LABELS[contact.role] : '—'}
              />
              <DetailRow
                label="Method"
                value={
                  approval.signature.method === 'typed'
                    ? 'Typed'
                    : approval.signature.method === 'drawn'
                      ? 'Drawn on screen'
                      : 'Uploaded image'
                }
              />
              <DetailRow
                label="Signed at"
                value={<span className="text-xs">{dateTime(approval.signedAt)}</span>}
              />
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Approved value" />
          <CardBody>
            <p className="tabular text-2xl font-semibold text-slate-900">
              {money(approval.approvedTotal)}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              of {estimate ? money(estimate.total) : '—'} presented
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Audit record"
            subtitle="Captured with the signature"
          />
          <CardBody>
            <dl>
              <SectionTitle>Device</SectionTitle>
              <p className="mb-3 text-sm text-slate-700">{approval.userAgent}</p>
              <SectionTitle>IP address</SectionTitle>
              <p className="tabular font-mono text-sm text-slate-700">
                {approval.ipAddress}
              </p>
            </dl>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
