'use client';

import { ExternalLink, FileText, Send } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState, SectionTitle } from '@/components/shared/Chrome';
import { PhotoGrid } from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { LINE_KIND_LABELS } from '@/lib/constants';
import { dateTime, money, percent, shortDate } from '@/lib/format';
import { delay, useDemo } from '@/lib/store';
import type { EstimateLine, Job } from '@/lib/types';

export function EstimateTab({ job }: { job: Job }) {
  const estimates = useDemo((s) => s.estimates);
  const sendEstimate = useDemo((s) => s.sendEstimate);
  const [sending, setSending] = useState(false);

  const estimate = estimates.find((item) => item.jobId === job.id);

  if (!estimate) {
    return (
      <Card>
        <EmptyState
          icon={<FileText className="size-5" />}
          title="No estimate yet"
          description="An estimate is built once diagnosis and inspection findings are in."
        />
      </Card>
    );
  }

  const recommended = estimate.lines.filter((l) => l.category === 'recommended');
  const optional = estimate.lines.filter((l) => l.category === 'optional');
  const canSend = !estimate.sentAt && job.status !== 'awaiting_approval';

  async function handleSend() {
    setSending(true);
    await delay();
    sendEstimate(job.id);
    setSending(false);
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Card>
          <CardHeader
            title={`Estimate ${estimate.estimateNumber}`}
            subtitle={
              estimate.sentAt
                ? `Sent to the customer ${dateTime(estimate.sentAt)}`
                : 'Not yet sent'
            }
            icon={<FileText className="size-4" />}
          />
          <CardBody className="space-y-5">
            <LineGroup
              title="Recommended"
              description="Work LTEK advises before the truck returns to service"
              lines={recommended}
            />
            {optional.length > 0 ? (
              <LineGroup
                title="Optional"
                description="Wearing but serviceable — the customer can defer these"
                lines={optional}
              />
            ) : null}
          </CardBody>
        </Card>
      </div>

      <div className="space-y-5">
        <Card>
          <CardHeader title="Totals" />
          <CardBody>
            <dl className="space-y-1.5">
              <Row label="Subtotal" value={money(estimate.subtotal)} />
              <Row
                label={`Tax (${percent(estimate.taxRate * 100, 2)})`}
                value={money(estimate.tax)}
              />
              <div className="mt-2 flex items-baseline justify-between border-t border-slate-200 pt-2.5">
                <dt className="text-sm font-semibold text-slate-900">Total</dt>
                <dd className="tabular text-lg font-semibold text-slate-900">
                  {money(estimate.total)}
                </dd>
              </div>
            </dl>

            <dl className="mt-4 space-y-1.5 border-t border-slate-200 pt-3">
              <Row label="Labor rate" value={`${money(estimate.laborRate)}/hr`} />
              <Row label="Created" value={shortDate(estimate.createdAt)} />
              {estimate.expiresAt ? (
                <Row label="Valid until" value={shortDate(estimate.expiresAt)} />
              ) : null}
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Customer approval"
            subtitle="The customer reviews findings, photos and prices on their phone"
          />
          <CardBody className="space-y-2">
            {canSend ? (
              <Button
                variant="primary"
                fullWidth
                loading={sending}
                icon={<Send className="size-4" />}
                onClick={handleSend}
              >
                Send for approval
              </Button>
            ) : (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                {job.approvalId
                  ? 'The customer has responded — see the Approval tab.'
                  : 'Sent. Waiting on the customer to review and sign.'}
              </p>
            )}

            <Link
              href={`/approve/${job.id}`}
              target="_blank"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-slate-700 ring-1 shadow-sm ring-slate-300 transition-colors hover:bg-slate-50"
            >
              <ExternalLink className="size-4" />
              Open the customer&apos;s view
            </Link>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function LineGroup({
  title,
  description,
  lines,
}: {
  title: string;
  description: string;
  lines: EstimateLine[];
}) {
  if (lines.length === 0) return null;

  return (
    <div>
      <SectionTitle>{title}</SectionTitle>
      <p className="mb-2 -mt-1 text-xs text-slate-500">{description}</p>
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
        {lines.map((line) => (
          <li key={line.id} className="px-3 py-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge size="sm">{LINE_KIND_LABELS[line.kind]}</Badge>
                  <p className="text-sm font-medium text-slate-800">
                    {line.description}
                  </p>
                </div>
                {line.detail ? (
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {line.detail}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-slate-500">
                  {line.hours !== undefined && line.rate !== undefined
                    ? `${line.hours} hrs × ${money(line.rate)}/hr`
                    : line.quantity !== undefined && line.unitPrice !== undefined
                      ? `${line.quantity} × ${money(line.unitPrice)}`
                      : 'Flat charge'}
                </p>
              </div>

              <div className="text-right">
                <p className="tabular text-sm font-semibold text-slate-900">
                  {money(line.total)}
                </p>
                {line.decision !== 'pending' ? (
                  <span
                    className={cn(
                      'mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
                      line.decision === 'approved'
                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                        : 'bg-red-50 text-red-700 ring-red-200',
                    )}
                  >
                    {line.decision === 'approved' ? 'Approved' : 'Declined'}
                  </span>
                ) : null}
              </div>
            </div>

            {line.attachments.length > 0 ? (
              <div className="mt-2.5">
                <PhotoGrid attachments={line.attachments} size="sm" />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="tabular text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}
