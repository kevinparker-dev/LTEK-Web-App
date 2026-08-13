'use client';

import {
  AlertTriangle,
  ArrowRight,
  ClipboardCheck,
  DollarSign,
  Phone,
  Receipt,
  ShieldCheck,
  ThumbsUp,
  Truck,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { PortalNav } from '@/components/portal/PortalNav';
import {
  PortalFigure,
  PortalNoAccount,
  PortalTitle,
} from '@/components/portal/PortalChrome';
import { usePortalFleet } from '@/components/portal/usePortalFleet';
import { Avatar, EmptyState, StatTile } from '@/components/shared/Chrome';
import {
  ComplianceBadge,
  DowntimeClock,
  InvoiceStatusBadge,
  JobStatusBadge,
} from '@/components/shared/Domain';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import {
  COMPLIANCE_DUE_SOON_DAYS,
  INSPECTION_TYPE_LABELS,
  STAFF_ROLE_LABELS,
} from '@/lib/constants';
import {
  dateTime,
  duePhrase,
  money,
  percent,
  phone,
  pluralize,
  shortDate,
} from '@/lib/format';

export default function PortalPage() {
  const portal = usePortalFleet();

  if (!portal) return <PortalNoAccount />;

  const {
    fleet,
    advisor,
    unitById,
    inShop,
    awaitingApproval,
    estimateByJob,
    staffById,
    invoices,
    balance,
    buckets,
    health,
    attention,
    jobs,
  } = portal;

  const jobById = new Map(jobs.map((job) => [job.id, job]));
  const overdueInvoices = invoices.filter((inv) => inv.status === 'overdue');

  return (
    <div>
      <PortalNav attention={attention.length} />

      <PortalTitle
        title={`Welcome back, ${fleet.name}`}
        subtitle={`${portal.units.length} units on the account · ${fleet.address.city}, ${fleet.address.state}`}
      />

      {/* Advisor ---------------------------------------------------- */}
      {advisor ? (
        <Card className="mb-6">
          <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Avatar initials={advisor.initials} size="md" />
              <div className="min-w-0">
                <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                  Your LTEK service advisor
                </p>
                <p className="font-semibold text-slate-900">{advisor.name}</p>
                <p className="text-sm text-slate-500">
                  {STAFF_ROLE_LABELS[advisor.role]}
                </p>
              </div>
            </div>
            <a
              href={`tel:${advisor.phone}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ltek-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-ltek-700"
            >
              <Phone className="size-4" aria-hidden />
              <span className="tabular">{phone(advisor.phone)}</span>
            </a>
          </CardBody>
        </Card>
      ) : null}

      {/* Metrics ---------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="In the shop now"
          value={inShop.length}
          hint={
            inShop.length === 0
              ? 'Every unit is on the road'
              : `${pluralize(inShop.length, 'unit')} off the road`
          }
          icon={<Truck className="size-4" />}
          tone={inShop.length > 0 ? 'warning' : 'success'}
        />
        <StatTile
          label="Waiting on you"
          value={awaitingApproval.length}
          hint={
            awaitingApproval.length === 0
              ? 'No estimates to review'
              : 'Estimates need your approval'
          }
          icon={<ThumbsUp className="size-4" />}
          tone={awaitingApproval.length > 0 ? 'danger' : 'success'}
        />
        <StatTile
          label="Compliance to action"
          value={attention.length}
          hint={`${buckets.overdue.length} expired · ${buckets.dueSoon.length} due within ${COMPLIANCE_DUE_SOON_DAYS} days`}
          icon={<ClipboardCheck className="size-4" />}
          tone={
            buckets.overdue.length > 0
              ? 'danger'
              : buckets.dueSoon.length > 0
                ? 'warning'
                : 'success'
          }
        />
        <StatTile
          label="Account balance"
          value={money(balance)}
          hint={
            overdueInvoices.length > 0
              ? `${overdueInvoices.length} ${pluralize(overdueInvoices.length, 'invoice')} past due`
              : 'Nothing past due'
          }
          icon={<DollarSign className="size-4" />}
          tone={overdueInvoices.length > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Needs your decision ---------------------------------------- */}
      <Card className="mt-6">
        <CardHeader
          title="Needs your decision"
          subtitle="Work we have quoted and cannot start until you approve it"
          icon={<ThumbsUp className="size-4" />}
        />
        {awaitingApproval.length === 0 ? (
          <EmptyState
            icon={<ThumbsUp className="size-5" />}
            title="Nothing is waiting on you"
            description="Every estimate we have sent has had a decision. We will text you the moment a new one is ready."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {awaitingApproval.map((job) => {
              const unit = unitById.get(job.unitId);
              const estimate = estimateByJob.get(job.id);
              return (
                <li key={job.id}>
                  <Link
                    href={`/approve/${job.id}`}
                    className="flex flex-col gap-3 border-l-4 border-l-amber-400 bg-amber-50/40 px-4 py-4 transition-colors hover:bg-amber-50 sm:flex-row sm:items-center sm:gap-5 sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">
                        Unit {unit?.unitNumber ?? '—'}
                        {unit ? (
                          <span className="ml-2 font-normal text-slate-500">
                            {unit.year} {unit.make} {unit.model}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                        {job.complaint}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {job.jobNumber}
                        {job.poNumber ? ` · PO ${job.poNumber}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <p className="tabular text-lg font-semibold text-slate-900">
                        {estimate ? money(estimate.total) : 'Estimate ready'}
                      </p>
                      <span className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-ltek-600 px-4 text-sm font-semibold text-white">
                        Review &amp; approve
                        <ArrowRight className="size-4" />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* In the shop ------------------------------------------------- */}
      <Card className="mt-6">
        <CardHeader
          title="In the shop right now"
          subtitle="Live status on every unit we have on site"
          icon={<Wrench className="size-4" />}
        />
        {inShop.length === 0 ? (
          <EmptyState
            icon={<Truck className="size-5" />}
            title="All of your units are on the road"
            description="Nothing is in the shop. We will let you know as soon as anything checks in."
          />
        ) : (
          <CardBody className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {inShop.map((job) => {
              const unit = unitById.get(job.unitId);
              const tech = job.assignedTechIds
                .map((id) => staffById.get(id))
                .find((member) => member !== undefined);
              return (
                <div
                  key={job.id}
                  className="rounded-xl p-4 ring-1 ring-slate-200 ring-inset"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">
                        Unit {unit?.unitNumber ?? '—'}
                      </p>
                      <p className="truncate text-sm text-slate-500">
                        {unit ? `${unit.year} ${unit.make} ${unit.model}` : ''}
                      </p>
                    </div>
                    <JobStatusBadge status={job.status} size="sm" />
                  </div>

                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                    {job.complaint}
                  </p>

                  <dl className="mt-3 space-y-1.5 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">Technician</dt>
                      <dd className="font-medium text-slate-900">
                        {tech ? tech.name : 'Being assigned'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">Off the road</dt>
                      <dd>
                        <DowntimeClock
                          checkedInAt={job.checkedInAt}
                          readyAt={job.readyAt}
                          promisedAt={job.promisedAt}
                        />
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">Expected ready</dt>
                      <dd className="tabular font-medium text-slate-900">
                        {job.readyAt
                          ? 'Ready for pickup'
                          : job.promisedAt
                            ? dateTime(job.promisedAt)
                            : 'To be confirmed'}
                      </dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </CardBody>
        )}
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Compliance ---------------------------------------------- */}
        <Card>
          <CardHeader
            title="Compliance"
            subtitle="DOT, BIT, 90-day and CARB across your fleet"
            icon={<ShieldCheck className="size-4" />}
            action={
              <Link
                href="/portal/compliance"
                className="text-sm font-semibold text-ltek-700 hover:text-ltek-800"
              >
                View all
              </Link>
            }
          />
          <CardBody>
            <div className="flex items-end justify-between gap-4">
              <PortalFigure
                label="Fleet compliance health"
                value={percent(health)}
                tone={
                  health >= 95 ? 'success' : health >= 80 ? 'warning' : 'danger'
                }
              />
              <PortalFigure
                label="Expired"
                value={buckets.overdue.length}
                tone={buckets.overdue.length > 0 ? 'danger' : 'success'}
              />
              <PortalFigure
                label="Due soon"
                value={buckets.dueSoon.length}
                tone={buckets.dueSoon.length > 0 ? 'warning' : 'success'}
              />
            </div>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={cn(
                  'h-full rounded-full',
                  health >= 95
                    ? 'bg-emerald-500'
                    : health >= 80
                      ? 'bg-amber-500'
                      : 'bg-red-500',
                )}
                style={{ width: `${Math.max(2, Math.min(100, health))}%` }}
              />
            </div>

            {attention.length === 0 ? (
              <p className="mt-4 flex items-center gap-2 text-sm text-emerald-700">
                <ShieldCheck className="size-4" aria-hidden />
                Every certification on your fleet is in date.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {attention.slice(0, 4).map((record) => {
                  const unit = unitById.get(record.unitId);
                  return (
                    <li
                      key={record.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          Unit {unit?.unitNumber ?? '—'} ·{' '}
                          {INSPECTION_TYPE_LABELS[record.type]}
                        </p>
                        <p className="tabular text-xs text-slate-500">
                          {shortDate(record.expiresAt)} ·{' '}
                          {duePhrase(record.expiresAt)}
                        </p>
                      </div>
                      <ComplianceBadge expiresAt={record.expiresAt} size="sm" />
                    </li>
                  );
                })}
                {attention.length > 4 ? (
                  <li className="pt-2.5">
                    <Link
                      href="/portal/compliance"
                      className="text-sm font-semibold text-ltek-700 hover:text-ltek-800"
                    >
                      {attention.length - 4} more need attention
                    </Link>
                  </li>
                ) : null}
              </ul>
            )}
          </CardBody>
        </Card>

        {/* Invoices ------------------------------------------------- */}
        <Card>
          <CardHeader
            title="Recent invoices"
            subtitle={`Terms: ${fleet.billing.consolidatedMonthly ? 'consolidated monthly statement' : 'invoice per repair order'}`}
            icon={<Receipt className="size-4" />}
            action={
              <Link
                href="/portal/invoices"
                className="text-sm font-semibold text-ltek-700 hover:text-ltek-800"
              >
                View all
              </Link>
            }
          />
          {invoices.length === 0 ? (
            <EmptyState
              icon={<Receipt className="size-5" />}
              title="No invoices yet"
              description="Completed work will appear here with the balance and payment terms."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {invoices.slice(0, 5).map((invoice) => {
                const job = jobById.get(invoice.jobId);
                const unit = job ? unitById.get(job.unitId) : undefined;
                return (
                  <li key={invoice.id}>
                    <Link
                      href="/portal/invoices"
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {invoice.invoiceNumber}
                          {unit ? (
                            <span className="ml-2 font-normal text-slate-500">
                              Unit {unit.unitNumber}
                            </span>
                          ) : null}
                        </p>
                        <p className="tabular mt-0.5 text-xs text-slate-500">
                          Issued {shortDate(invoice.issuedAt)} · due{' '}
                          {shortDate(invoice.dueAt)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="tabular text-sm font-semibold text-slate-900">
                          {money(invoice.balance > 0 ? invoice.balance : invoice.total)}
                        </p>
                        <InvoiceStatusBadge status={invoice.status} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {buckets.overdue.length > 0 ? (
        <Link
          href="/portal/compliance"
          className="mt-6 flex items-start gap-3 rounded-xl bg-red-50 p-4 ring-1 ring-red-200 ring-inset transition-colors hover:bg-red-100/70"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold text-red-800">
              {buckets.overdue.length}{' '}
              {pluralize(buckets.overdue.length, 'certification')} on your fleet
              {buckets.overdue.length === 1 ? ' has' : ' have'} expired
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              Those units can be placed out of service at roadside. Request a
              booking and we will get them inspected.
            </p>
          </div>
          <ArrowRight className="mt-0.5 ml-auto size-5 shrink-0 text-red-400" />
        </Link>
      ) : null}
    </div>
  );
}
