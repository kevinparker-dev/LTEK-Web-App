'use client';

import { ChevronDown, FileText, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { EmptyState, PageHeader, StatTile } from '@/components/shared/Chrome';
import { InvoiceStatusBadge } from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { BILLING_TERMS_LABELS } from '@/lib/constants';
import { money, moneyCompact, shortDate } from '@/lib/format';
import { indexById, useDemo } from '@/lib/store';
import type { Statement } from '@/lib/types';

const STATUS_TONE: Record<Statement['status'], string> = {
  open: 'bg-blue-50 text-blue-700 ring-blue-200',
  sent: 'bg-slate-100 text-slate-700 ring-slate-200',
  paid: 'bg-green-50 text-green-700 ring-green-200',
  overdue: 'bg-red-50 text-red-700 ring-red-200',
};

const STATUS_LABEL: Record<Statement['status'], string> = {
  open: 'Open',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue',
};

export default function StatementsPage() {
  const statements = useDemo((s) => s.statements);
  const invoices = useDemo((s) => s.invoices);
  const fleets = useDemo((s) => s.fleets);
  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);

  const [expanded, setExpanded] = useState<string | null>(null);
  const [fleetFilter, setFleetFilter] = useState('all');

  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);
  const invoiceIndex = useMemo(() => indexById(invoices), [invoices]);
  const jobIndex = useMemo(() => indexById(jobs), [jobs]);
  const unitIndex = useMemo(() => indexById(units), [units]);

  const rows = useMemo(
    () =>
      statements
        .filter((s) => (fleetFilter === 'all' ? true : s.fleetId === fleetFilter))
        .sort((a, b) => b.periodEnd.localeCompare(a.periodEnd)),
    [statements, fleetFilter],
  );

  const openValue = useMemo(
    () =>
      Math.round(
        statements
          .filter((s) => s.status !== 'paid')
          .reduce((sum, s) => sum + s.balance, 0) * 100,
      ) / 100,
    [statements],
  );

  const overdueValue = useMemo(
    () =>
      Math.round(
        statements
          .filter((s) => s.status === 'overdue')
          .reduce((sum, s) => sum + s.balance, 0) * 100,
      ) / 100,
    [statements],
  );

  const consolidatedFleets = useMemo(
    () => fleets.filter((fleet) => fleet.billing.consolidatedMonthly),
    [fleets],
  );

  return (
    <div>
      <PageHeader
        title="Fleet Statements"
        subtitle="One monthly bill per fleet instead of an invoice per repair"
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Statements"
          value={statements.length}
          hint={`${consolidatedFleets.length} fleets on monthly billing`}
          icon={<FileText className="size-4" />}
        />
        <StatTile
          label="Open balance"
          value={moneyCompact(openValue)}
          hint="Across unpaid statements"
          icon={<Wallet className="size-4" />}
        />
        <StatTile
          label="Overdue"
          value={moneyCompact(overdueValue)}
          hint={`${statements.filter((s) => s.status === 'overdue').length} statements past due`}
          icon={<Wallet className="size-4" />}
          tone={overdueValue > 0 ? 'danger' : 'success'}
        />
        <StatTile
          label="Paid"
          value={statements.filter((s) => s.status === 'paid').length}
          hint="Settled in full"
          icon={<FileText className="size-4" />}
          tone="success"
        />
      </div>

      <div className="mb-4 rounded-lg bg-white px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
        Fleets on net terms are billed once a month rather than per repair order.
        Every invoice raised in the period is rolled into a single statement, which
        is what a fleet&apos;s accounts department actually wants to receive.
      </div>

      <div className="mb-4">
        <select
          value={fleetFilter}
          onChange={(event) => setFleetFilter(event.target.value)}
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All fleets</option>
          {consolidatedFleets.map((fleet) => (
            <option key={fleet.id} value={fleet.id}>
              {fleet.name}
            </option>
          ))}
        </select>
      </div>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText className="size-5" />}
            title="No statements yet"
            description="Statements are generated for fleets on consolidated monthly billing."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((statement) => {
            const fleet = fleetIndex.get(statement.fleetId);
            const isOpen = expanded === statement.id;

            return (
              <Card key={statement.id}>
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : statement.id)}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50"
                >
                  <ChevronDown
                    className={cn(
                      'size-4 shrink-0 text-slate-400 transition-transform',
                      isOpen && 'rotate-180',
                    )}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {fleet?.name ?? '—'}
                      </span>
                      <Badge tone={STATUS_TONE[statement.status]} size="sm">
                        {STATUS_LABEL[statement.status]}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {statement.statementNumber} ·{' '}
                      {shortDate(statement.periodStart)} –{' '}
                      {shortDate(statement.periodEnd)} ·{' '}
                      {statement.invoiceIds.length}{' '}
                      {statement.invoiceIds.length === 1 ? 'invoice' : 'invoices'}
                      {fleet ? ` · ${BILLING_TERMS_LABELS[fleet.billing.terms]}` : ''}
                    </p>
                  </div>

                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="tabular font-semibold text-slate-900">
                      {money(statement.total)}
                    </p>
                    <p
                      className={cn(
                        'tabular text-xs',
                        statement.balance > 0 ? 'text-red-600' : 'text-emerald-700',
                      )}
                    >
                      {statement.balance > 0
                        ? `${money(statement.balance)} due`
                        : 'Settled'}
                    </p>
                  </div>
                </button>

                {isOpen ? (
                  <div className="border-t border-slate-200">
                    <ul className="divide-y divide-slate-100">
                      {statement.invoiceIds.map((invoiceId) => {
                        const invoice = invoiceIndex.get(invoiceId);
                        if (!invoice) return null;
                        const job = jobIndex.get(invoice.jobId);
                        const unit = job ? unitIndex.get(job.unitId) : undefined;

                        return (
                          <li key={invoiceId}>
                            <Link
                              href={`/invoices/${invoice.id}`}
                              className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-slate-50"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-slate-800">
                                  {invoice.invoiceNumber}
                                  {unit ? ` · Unit ${unit.unitNumber}` : ''}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                  Issued {shortDate(invoice.issuedAt)}
                                  {job ? ` · ${job.jobNumber}` : ''}
                                  {invoice.poNumber ? ` · PO ${invoice.poNumber}` : ''}
                                </p>
                              </div>
                              <InvoiceStatusBadge status={invoice.status} />
                              <span className="tabular w-24 shrink-0 text-right text-sm font-medium text-slate-900">
                                {money(invoice.total)}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="flex flex-wrap justify-end gap-6 border-t border-slate-200 bg-slate-50 px-5 py-3 text-sm">
                      <Figure label="Total" value={money(statement.total)} />
                      <Figure label="Paid" value={money(statement.amountPaid)} />
                      <Figure
                        label="Balance"
                        value={money(statement.balance)}
                        tone={statement.balance > 0 ? 'danger' : 'success'}
                      />
                      <Figure label="Due" value={shortDate(statement.dueAt)} />
                    </div>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Figure({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'danger' | 'success';
}) {
  return (
    <div className="text-right">
      <p className="text-xs text-slate-500">{label}</p>
      <p
        className={cn(
          'tabular font-semibold',
          tone === 'danger'
            ? 'text-red-600'
            : tone === 'success'
              ? 'text-emerald-700'
              : 'text-slate-900',
        )}
      >
        {value}
      </p>
    </div>
  );
}
