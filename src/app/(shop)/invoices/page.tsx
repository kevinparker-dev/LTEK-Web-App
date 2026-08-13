'use client';

import { differenceInCalendarDays, parseISO } from 'date-fns';
import {
  AlertTriangle,
  CalendarClock,
  DollarSign,
  Receipt,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { EmptyState, PageHeader, StatTile } from '@/components/shared/Chrome';
import { InvoiceStatusBadge } from '@/components/shared/Domain';
import { Card } from '@/components/ui/Card';
import { TableWrap, Td, Th, Tr } from '@/components/ui/Table';
import { cn } from '@/lib/cn';
import { BILLING_TERMS_LABELS, INVOICE_STATUS_CONFIG } from '@/lib/constants';
import { money, moneyCompact, shortDate } from '@/lib/format';
import { outstandingBalance } from '@/lib/metrics';
import { indexById, useDemo } from '@/lib/store';
import type { Invoice, InvoiceStatus } from '@/lib/types';

const STATUS_OPTIONS = Object.keys(INVOICE_STATUS_CONFIG) as InvoiceStatus[];

/** An invoice with a balance whose due date has passed. */
export function isOverdue(invoice: Invoice): boolean {
  if (invoice.status === 'paid' || invoice.status === 'void') return false;
  if (invoice.balance <= 0) return false;
  return differenceInCalendarDays(parseISO(invoice.dueAt), new Date()) < 0;
}

export default function InvoicesPage() {
  const router = useRouter();

  const invoices = useDemo((s) => s.invoices);
  const fleets = useDemo((s) => s.fleets);
  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [fleetFilter, setFleetFilter] = useState('all');
  const [overdueOnly, setOverdueOnly] = useState(false);

  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);
  const jobIndex = useMemo(() => indexById(jobs), [jobs]);
  const unitIndex = useMemo(() => indexById(units), [units]);

  const unitForInvoice = useMemo(() => {
    const map = new Map<string, string>();
    invoices.forEach((invoice) => {
      const job = jobIndex.get(invoice.jobId);
      const unit = job ? unitIndex.get(job.unitId) : undefined;
      if (unit) map.set(invoice.id, unit.unitNumber);
    });
    return map;
  }, [invoices, jobIndex, unitIndex]);

  /* Metrics ---------------------------------------------------------- */

  const outstanding = useMemo(() => outstandingBalance(invoices), [invoices]);

  const overdueAmount = useMemo(
    () =>
      invoices
        .filter(isOverdue)
        .reduce((sum, invoice) => sum + invoice.balance, 0),
    [invoices],
  );

  const paidThisMonth = useMemo(() => {
    const now = new Date();
    return invoices.reduce(
      (sum, invoice) =>
        sum +
        invoice.payments
          .filter((payment) => {
            const received = parseISO(payment.receivedAt);
            return (
              received.getFullYear() === now.getFullYear() &&
              received.getMonth() === now.getMonth()
            );
          })
          .reduce((inner, payment) => inner + payment.amount, 0),
      0,
    );
  }, [invoices]);

  const averageDaysToPay = useMemo(() => {
    const spans = invoices.flatMap((invoice) =>
      invoice.payments.map((payment) =>
        differenceInCalendarDays(
          parseISO(payment.receivedAt),
          parseISO(invoice.issuedAt),
        ),
      ),
    );
    if (spans.length === 0) return null;
    return Math.round(spans.reduce((a, b) => a + b, 0) / spans.length);
  }, [invoices]);

  /* Rows ------------------------------------------------------------- */

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return invoices
      .filter((invoice) =>
        statusFilter === 'all' ? true : invoice.status === statusFilter,
      )
      .filter((invoice) =>
        fleetFilter === 'all' ? true : invoice.fleetId === fleetFilter,
      )
      .filter((invoice) => (overdueOnly ? isOverdue(invoice) : true))
      .filter((invoice) => {
        if (!needle) return true;
        const fleet = fleetIndex.get(invoice.fleetId);
        const job = jobIndex.get(invoice.jobId);
        return [
          invoice.invoiceNumber,
          invoice.poNumber,
          fleet?.name,
          job?.jobNumber,
          unitForInvoice.get(invoice.id),
        ]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLowerCase().includes(needle));
      })
      .sort(
        (a, b) =>
          parseISO(b.issuedAt).getTime() - parseISO(a.issuedAt).getTime(),
      );
  }, [
    invoices,
    query,
    statusFilter,
    fleetFilter,
    overdueOnly,
    fleetIndex,
    jobIndex,
    unitForInvoice,
  ]);

  const filtersActive =
    query !== '' ||
    statusFilter !== 'all' ||
    fleetFilter !== 'all' ||
    overdueOnly;

  const filteredTotal = rows.reduce((sum, invoice) => sum + invoice.total, 0);

  function clearFilters() {
    setQuery('');
    setStatusFilter('all');
    setFleetFilter('all');
    setOverdueOnly(false);
  }

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle={`${invoices.length} invoices · ${money(
          outstanding,
        )} still outstanding`}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Total outstanding"
          value={moneyCompact(outstanding)}
          hint={`${
            invoices.filter((i) => i.balance > 0 && i.status !== 'void').length
          } invoices with a balance`}
          icon={<Wallet className="size-4" />}
        />
        <StatTile
          label="Overdue"
          value={moneyCompact(overdueAmount)}
          hint={`${invoices.filter(isOverdue).length} past their due date`}
          icon={<AlertTriangle className="size-4" />}
          tone={overdueAmount > 0 ? 'danger' : 'success'}
          onClick={() => {
            setOverdueOnly(true);
            setStatusFilter('all');
          }}
        />
        <StatTile
          label="Paid this month"
          value={moneyCompact(paidThisMonth)}
          hint="Payments received since the 1st"
          icon={<DollarSign className="size-4" />}
        />
        <StatTile
          label="Avg days to pay"
          value={averageDaysToPay === null ? '—' : `${averageDaysToPay} days`}
          hint="From issue date to payment received"
          icon={<CalendarClock className="size-4" />}
          tone={
            averageDaysToPay !== null && averageDaysToPay > 30
              ? 'warning'
              : 'default'
          }
        />
      </div>

      {/* Filters ---------------------------------------------------- */}
      <div className="mt-6 mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Invoice, PO, fleet, unit, RO…"
            aria-label="Search invoices"
            className="w-full rounded-lg bg-white py-2 pr-3 pl-9 text-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as typeof statusFilter)
          }
          aria-label="Filter by status"
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {INVOICE_STATUS_CONFIG[status].label}
            </option>
          ))}
        </select>

        <select
          value={fleetFilter}
          onChange={(event) => setFleetFilter(event.target.value)}
          aria-label="Filter by fleet"
          className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
        >
          <option value="all">All fleets</option>
          {fleets.map((fleet) => (
            <option key={fleet.id} value={fleet.id}>
              {fleet.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setOverdueOnly((value) => !value)}
          aria-pressed={overdueOnly}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium ring-1 transition-colors',
            overdueOnly
              ? 'bg-red-50 text-red-700 ring-red-300'
              : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
          )}
        >
          <AlertTriangle className="size-4" />
          Overdue only
        </button>

        {filtersActive ? (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-4" />
            Clear
          </button>
        ) : null}

        <p className="tabular ml-auto text-sm text-slate-500">
          {rows.length} shown · {money(filteredTotal)}
        </p>
      </div>

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Receipt className="size-5" />}
            title={
              filtersActive ? 'No invoices match these filters' : 'No invoices yet'
            }
            description={
              filtersActive
                ? 'Try clearing the search or widening the filters.'
                : 'Invoices appear here once a job is completed and billed.'
            }
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Invoice</Th>
                <Th>Fleet</Th>
                <Th>Unit</Th>
                <Th>Issued</Th>
                <Th>Due</Th>
                <Th align="right">Total</Th>
                <Th align="right">Paid</Th>
                <Th align="right">Balance</Th>
                <Th>Status</Th>
                <Th>Terms</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((invoice) => {
                const fleet = fleetIndex.get(invoice.fleetId);
                const job = jobIndex.get(invoice.jobId);
                const overdue = isOverdue(invoice);

                return (
                  <Tr
                    key={invoice.id}
                    onClick={() => router.push(`/invoices/${invoice.id}`)}
                  >
                    <Td>
                      <span className="font-semibold text-slate-900">
                        {invoice.invoiceNumber}
                      </span>
                      <p className="text-xs text-slate-500">
                        {job?.jobNumber ?? '—'}
                        {invoice.poNumber ? ` · PO ${invoice.poNumber}` : ''}
                      </p>
                    </Td>
                    <Td>{fleet?.name ?? '—'}</Td>
                    <Td>
                      {unitForInvoice.get(invoice.id)
                        ? `Unit ${unitForInvoice.get(invoice.id)}`
                        : '—'}
                    </Td>
                    <Td className="tabular whitespace-nowrap">
                      {shortDate(invoice.issuedAt)}
                    </Td>
                    <Td
                      className={cn(
                        'tabular whitespace-nowrap',
                        overdue && 'font-medium text-red-600',
                      )}
                    >
                      {shortDate(invoice.dueAt)}
                    </Td>
                    <Td align="right" className="tabular font-medium">
                      {money(invoice.total)}
                    </Td>
                    <Td align="right" className="tabular text-slate-500">
                      {invoice.amountPaid > 0 ? money(invoice.amountPaid) : '—'}
                    </Td>
                    <Td
                      align="right"
                      className={cn(
                        'tabular font-semibold',
                        invoice.balance > 0 ? 'text-slate-900' : 'text-slate-400',
                      )}
                    >
                      {invoice.balance > 0 ? money(invoice.balance) : '—'}
                    </Td>
                    <Td>
                      <InvoiceStatusBadge
                        status={overdue ? 'overdue' : invoice.status}
                      />
                    </Td>
                    <Td className="whitespace-nowrap text-slate-500">
                      {BILLING_TERMS_LABELS[invoice.terms]}
                      {invoice.statementId ? (
                        <span className="block text-xs text-slate-400">
                          On statement
                        </span>
                      ) : null}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
