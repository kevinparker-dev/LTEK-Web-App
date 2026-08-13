'use client';

import { ArrowRight, Receipt } from 'lucide-react';
import Link from 'next/link';
import { DetailRow, EmptyState } from '@/components/shared/Chrome';
import { InvoiceStatusBadge } from '@/components/shared/Domain';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { BILLING_TERMS_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/constants';
import { money, shortDate } from '@/lib/format';
import { useDemo } from '@/lib/store';
import type { Job } from '@/lib/types';

export function InvoiceTab({ job }: { job: Job }) {
  const invoices = useDemo((s) => s.invoices);
  const invoice = invoices.find((item) => item.jobId === job.id);

  if (!invoice) {
    return (
      <Card>
        <EmptyState
          icon={<Receipt className="size-5" />}
          title="Not invoiced yet"
          description="An invoice is raised from the approved work once the job is complete."
        />
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader
          title={`Invoice ${invoice.invoiceNumber}`}
          subtitle={`Issued ${shortDate(invoice.issuedAt)} · due ${shortDate(invoice.dueAt)}`}
          icon={<Receipt className="size-4" />}
          action={<InvoiceStatusBadge status={invoice.status} />}
        />
        <CardBody>
          <ul className="divide-y divide-slate-100">
            {invoice.lines.map((line) => (
              <li
                key={line.id}
                className="flex items-start justify-between gap-4 py-2.5"
              >
                <p className="min-w-0 text-sm text-slate-700">
                  {line.description}
                </p>
                <p className="tabular shrink-0 text-sm font-medium text-slate-900">
                  {money(line.total)}
                </p>
              </li>
            ))}
          </ul>

          {invoice.noFixNoFee?.applied ? (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="text-sm font-semibold text-amber-900">
                No Fix, No Fee applied — {money(invoice.noFixNoFee.waivedAmount)}{' '}
                waived
              </p>
              <p className="mt-1 text-sm text-amber-800">
                {invoice.noFixNoFee.reason}
              </p>
            </div>
          ) : null}

          <dl className="mt-4 border-t border-slate-200 pt-3">
            <DetailRow label="Subtotal" value={money(invoice.subtotal)} />
            <DetailRow label="Tax" value={money(invoice.tax)} />
            <DetailRow
              label="Total"
              value={
                <span className="text-base font-semibold">
                  {money(invoice.total)}
                </span>
              }
            />
            <DetailRow label="Paid" value={money(invoice.amountPaid)} />
            <DetailRow
              label="Balance"
              value={
                <span
                  className={
                    invoice.balance > 0
                      ? 'font-semibold text-red-600'
                      : 'font-semibold text-emerald-700'
                  }
                >
                  {money(invoice.balance)}
                </span>
              }
            />
          </dl>
        </CardBody>
      </Card>

      <div className="space-y-5">
        <Card>
          <CardHeader title="Terms" />
          <CardBody>
            <dl>
              <DetailRow
                label="Payment terms"
                value={BILLING_TERMS_LABELS[invoice.terms]}
              />
              <DetailRow label="Due" value={shortDate(invoice.dueAt)} />
              {invoice.poNumber ? (
                <DetailRow label="PO number" value={invoice.poNumber} />
              ) : null}
              {invoice.statementId ? (
                <DetailRow
                  label="Billing"
                  value="On monthly statement"
                />
              ) : null}
            </dl>

            <Link
              href={`/invoices/${invoice.id}`}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-ltek-600 px-4 text-sm font-medium text-white transition-colors hover:bg-ltek-700"
            >
              Open full invoice
              <ArrowRight className="size-4" />
            </Link>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Payments" />
          <CardBody>
            {invoice.payments.length === 0 ? (
              <p className="text-sm text-slate-500">No payments received yet.</p>
            ) : (
              <ul className="space-y-2">
                {invoice.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-800">
                        {PAYMENT_METHOD_LABELS[payment.method]}
                      </p>
                      <p className="text-xs text-slate-500">
                        {shortDate(payment.receivedAt)}
                        {payment.reference ? ` · ref ${payment.reference}` : ''}
                      </p>
                    </div>
                    <span className="tabular font-medium text-slate-900">
                      {money(payment.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
