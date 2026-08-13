'use client';

import {
  ChevronDown,
  ChevronRight,
  FileText,
  Receipt,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import {
  PortalFigure,
  PortalNoAccount,
  PortalTitle,
} from '@/components/portal/PortalChrome';
import { PortalNav } from '@/components/portal/PortalNav';
import { usePortalFleet } from '@/components/portal/usePortalFleet';
import { EmptyState } from '@/components/shared/Chrome';
import { InvoiceStatusBadge } from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';
import { BILLING_TERMS_LABELS } from '@/lib/constants';
import {
  daysUntil,
  money,
  pluralize,
  shortDate,
} from '@/lib/format';
import type { ID, Statement } from '@/lib/types';

type BillingTab = 'invoices' | 'statements';

const STATEMENT_TONE: Record<Statement['status'], string> = {
  open: 'bg-blue-50 text-blue-700 ring-blue-200',
  sent: 'bg-blue-50 text-blue-700 ring-blue-200',
  paid: 'bg-green-50 text-green-700 ring-green-200',
  overdue: 'bg-red-50 text-red-700 ring-red-200',
};

const STATEMENT_LABEL: Record<Statement['status'], string> = {
  open: 'Open',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue',
};

export default function PortalInvoicesPage() {
  const portal = usePortalFleet();
  const [tab, setTab] = useState<BillingTab>('invoices');
  const [expanded, setExpanded] = useState<ReadonlySet<ID>>(new Set<ID>());

  if (!portal) return <PortalNoAccount />;

  const { fleet, invoices, statements, balance, unitById, jobs, attention } =
    portal;

  const jobById = new Map(jobs.map((job) => [job.id, job]));
  const invoiceById = new Map(invoices.map((invoice) => [invoice.id, invoice]));
  const pastDue = invoices.filter((invoice) => invoice.status === 'overdue');
  const pastDueTotal = pastDue.reduce((sum, invoice) => sum + invoice.balance, 0);

  function toggleStatement(id: ID) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function unitLabel(jobId: ID): string | undefined {
    const job = jobById.get(jobId);
    if (!job) return undefined;
    const unit = unitById.get(job.unitId);
    return unit ? `Unit ${unit.unitNumber}` : undefined;
  }

  return (
    <div>
      <PortalNav attention={attention.length} />

      <PortalTitle
        title="Billing"
        subtitle={`${BILLING_TERMS_LABELS[fleet.billing.terms]}${
          fleet.billing.consolidatedMonthly
            ? ' · consolidated monthly statement'
            : ''
        }${fleet.billing.requiresPO ? ' · PO required on every job' : ''}`}
      />

      {/* Summary ----------------------------------------------------- */}
      <Card className="mb-6">
        <CardBody className="flex flex-wrap items-end justify-between gap-6">
          <PortalFigure
            label="Current balance"
            value={money(balance)}
            tone={balance > 0 ? 'default' : 'success'}
          />
          <PortalFigure
            label={`Past due (${pastDue.length} ${pluralize(pastDue.length, 'invoice')})`}
            value={money(pastDueTotal)}
            tone={pastDueTotal > 0 ? 'danger' : 'success'}
          />
          <PortalFigure
            label="Invoices on file"
            value={invoices.length}
          />
          {fleet.billing.autoApproveLimit ? (
            <PortalFigure
              label="Auto-approve limit"
              value={money(fleet.billing.autoApproveLimit)}
            />
          ) : null}
        </CardBody>
      </Card>

      <Card>
        <Tabs
          className="px-2"
          active={tab}
          onChange={(id) => setTab(id as BillingTab)}
          tabs={[
            { id: 'invoices', label: 'Invoices', count: invoices.length },
            {
              id: 'statements',
              label: 'Monthly statements',
              count: statements.length,
            },
          ]}
        />

        {tab === 'invoices' ? (
          invoices.length === 0 ? (
            <EmptyState
              icon={<Receipt className="size-5" />}
              title="No invoices yet"
              description="Once a repair order is closed out, the invoice appears here with its terms and balance."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {invoices.map((invoice) => {
                const days = daysUntil(invoice.dueAt);
                const overdue = invoice.status === 'overdue';
                const unit = unitLabel(invoice.jobId);
                return (
                  <li
                    key={invoice.id}
                    className={cn(
                      'border-l-4 px-4 py-4 sm:px-5',
                      overdue ? 'border-l-red-500 bg-red-50/50' : 'border-l-transparent',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-slate-900">
                            {invoice.invoiceNumber}
                          </p>
                          <InvoiceStatusBadge status={invoice.status} />
                          {invoice.statementId ? (
                            <Badge size="sm">On monthly statement</Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm text-slate-600">
                          {unit ?? 'Fleet service'}
                          {invoice.poNumber ? ` · PO ${invoice.poNumber}` : ''}
                        </p>
                        <p className="tabular mt-1 text-xs text-slate-500">
                          Issued {shortDate(invoice.issuedAt)} ·{' '}
                          {BILLING_TERMS_LABELS[invoice.terms]} · due{' '}
                          {shortDate(invoice.dueAt)}
                        </p>
                        {invoice.balance > 0 ? (
                          <p
                            className={cn(
                              'tabular mt-1 text-xs font-semibold',
                              overdue || days < 0
                                ? 'text-red-700'
                                : 'text-slate-500',
                            )}
                          >
                            {days < 0
                              ? `${Math.abs(days)} ${pluralize(Math.abs(days), 'day')} past due`
                              : days === 0
                                ? 'Due today'
                                : `Due in ${days} ${pluralize(days, 'day')}`}
                          </p>
                        ) : null}
                        {invoice.noFixNoFee?.applied ? (
                          <p className="mt-1 text-xs font-medium text-ltek-700">
                            No Fix, No Fee applied — {money(invoice.noFixNoFee.waivedAmount)} waived
                          </p>
                        ) : null}
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="tabular text-lg font-semibold text-slate-900">
                          {money(invoice.total)}
                        </p>
                        <p
                          className={cn(
                            'tabular text-sm',
                            invoice.balance > 0
                              ? 'font-semibold text-slate-700'
                              : 'text-emerald-700',
                          )}
                        >
                          {invoice.balance > 0
                            ? `${money(invoice.balance)} outstanding`
                            : 'Paid in full'}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        ) : statements.length === 0 ? (
          <EmptyState
            icon={<FileText className="size-5" />}
            title="No monthly statements yet"
            description={
              fleet.billing.consolidatedMonthly
                ? 'Your first consolidated statement will be issued at the end of this billing period.'
                : 'This account is billed per repair order rather than on a monthly statement.'
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {statements.map((statement) => {
              const open = expanded.has(statement.id);
              return (
                <li key={statement.id}>
                  <button
                    type="button"
                    onClick={() => toggleStatement(statement.id)}
                    aria-expanded={open}
                    className={cn(
                      'flex w-full items-center gap-3 border-l-4 px-4 py-4 text-left transition-colors hover:bg-slate-50 sm:px-5',
                      statement.status === 'overdue'
                        ? 'border-l-red-500 bg-red-50/50'
                        : 'border-l-transparent',
                    )}
                  >
                    {open ? (
                      <ChevronDown className="size-5 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronRight className="size-5 shrink-0 text-slate-400" />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900">
                          {statement.statementNumber}
                        </p>
                        <Badge tone={STATEMENT_TONE[statement.status]} size="sm">
                          {STATEMENT_LABEL[statement.status]}
                        </Badge>
                      </div>
                      <p className="tabular mt-1 text-sm text-slate-600">
                        {shortDate(statement.periodStart)} –{' '}
                        {shortDate(statement.periodEnd)} ·{' '}
                        {statement.invoiceIds.length}{' '}
                        {pluralize(statement.invoiceIds.length, 'invoice')}
                      </p>
                      <p className="tabular mt-0.5 text-xs text-slate-500">
                        Issued {shortDate(statement.issuedAt)} · due{' '}
                        {shortDate(statement.dueAt)}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="tabular font-semibold text-slate-900">
                        {money(statement.total)}
                      </p>
                      <p
                        className={cn(
                          'tabular text-sm',
                          statement.balance > 0
                            ? 'font-semibold text-slate-700'
                            : 'text-emerald-700',
                        )}
                      >
                        {statement.balance > 0
                          ? `${money(statement.balance)} due`
                          : 'Settled'}
                      </p>
                    </div>
                  </button>

                  {open ? (
                    <div className="bg-slate-50 px-4 pb-4 sm:px-5">
                      <ul className="divide-y divide-slate-200">
                        {statement.invoiceIds.map((invoiceId) => {
                          const invoice = invoiceById.get(invoiceId);
                          if (!invoice) {
                            return (
                              <li
                                key={invoiceId}
                                className="py-2.5 text-sm text-slate-500"
                              >
                                Invoice no longer available
                              </li>
                            );
                          }
                          const unit = unitLabel(invoice.jobId);
                          return (
                            <li
                              key={invoiceId}
                              className="flex items-center justify-between gap-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900">
                                  {invoice.invoiceNumber}
                                  {unit ? (
                                    <span className="ml-2 font-normal text-slate-500">
                                      {unit}
                                    </span>
                                  ) : null}
                                </p>
                                <p className="tabular text-xs text-slate-500">
                                  {shortDate(invoice.issuedAt)}
                                  {invoice.poNumber
                                    ? ` · PO ${invoice.poNumber}`
                                    : ''}
                                </p>
                              </div>
                              <div className="shrink-0 text-right">
                                <p className="tabular text-sm font-semibold text-slate-900">
                                  {money(invoice.total)}
                                </p>
                                <InvoiceStatusBadge status={invoice.status} />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <p className="mt-4 flex items-start gap-2 text-sm text-slate-500">
        <Wallet className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
        Payments are handled by your accounts payable contact on{' '}
        {BILLING_TERMS_LABELS[fleet.billing.terms]} terms. Questions on a line
        item? Call your service advisor and we will walk through it.
      </p>
    </div>
  );
}
