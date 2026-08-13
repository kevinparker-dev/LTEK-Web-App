'use client';

import { ArrowLeft, Printer, Receipt, Send, Wallet } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { EmptyState, SectionTitle } from '@/components/shared/Chrome';
import { InvoiceStatusBadge } from '@/components/shared/Domain';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Select, TextInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import {
  BILLING_TERMS_LABELS,
  LINE_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
} from '@/lib/constants';
import { money, phone as formatPhone, shortDate } from '@/lib/format';
import { byId, delay, useDemo } from '@/lib/store';
import type { LineKind, PaymentMethod } from '@/lib/types';

const KIND_ORDER: LineKind[] = [
  'diagnostic',
  'labor',
  'part',
  'travel',
  'fee',
  'supplies',
];

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();

  const invoices = useDemo((s) => s.invoices);
  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const settings = useDemo((s) => s.settings);
  const recordPayment = useDemo((s) => s.recordPayment);

  const invoice = invoices.find((item) => item.id === params.id);

  const [payOpen, setPayOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('ach');
  const [reference, setReference] = useState('');
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const grouped = useMemo(() => {
    if (!invoice) return [];
    return KIND_ORDER.map((kind) => ({
      kind,
      lines: invoice.lines.filter((line) => line.kind === kind),
    })).filter((group) => group.lines.length > 0);
  }, [invoice]);

  if (!invoice) {
    return (
      <Card>
        <EmptyState
          icon={<Receipt className="size-5" />}
          title="Invoice not found"
          description="This invoice does not exist in the demo dataset."
          action={
            <Link
              href="/invoices"
              className="inline-flex h-10 items-center rounded-lg bg-ltek-600 px-4 text-sm font-medium text-white hover:bg-ltek-700"
            >
              Back to invoices
            </Link>
          }
        />
      </Card>
    );
  }

  const job = byId(jobs, invoice.jobId);
  const unit = job ? byId(units, job.unitId) : undefined;
  const fleet = byId(fleets, invoice.fleetId);

  function openPayment() {
    if (!invoice) return;
    setAmount(invoice.balance.toFixed(2));
    setReference('');
    setPayOpen(true);
  }

  async function handleRecordPayment() {
    if (!invoice) return;
    const value = Number.parseFloat(amount);
    if (!Number.isFinite(value) || value <= 0) return;

    setSaving(true);
    await delay();
    recordPayment(invoice.id, {
      amount: Math.round(value * 100) / 100,
      method,
      reference: reference.trim() || undefined,
      receivedAt: new Date().toISOString().slice(0, 10),
      recordedByStaffId: 'stf-karen',
    });
    setSaving(false);
    setPayOpen(false);
  }

  async function handleSend() {
    setSending(true);
    await delay();
    setSending(false);
    setSent(true);
  }

  const amountValid =
    Number.isFinite(Number.parseFloat(amount)) && Number.parseFloat(amount) > 0;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-700"
        >
          <ArrowLeft className="size-4" />
          Invoices
        </Link>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            icon={<Printer className="size-4" />}
            onClick={() => window.print()}
          >
            Print
          </Button>
          <Button
            variant="secondary"
            loading={sending}
            icon={<Send className="size-4" />}
            onClick={handleSend}
          >
            {sent ? 'Sent' : 'Send to customer'}
          </Button>
          {invoice.balance > 0 ? (
            <Button
              variant="primary"
              icon={<Wallet className="size-4" />}
              onClick={openPayment}
            >
              Record payment
            </Button>
          ) : null}
        </div>
      </div>

      {sent ? (
        <div className="no-print mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
          Invoice {invoice.invoiceNumber} emailed to {fleet?.email ?? 'the customer'}.
          In the prototype this is simulated — no mail is actually delivered.
        </div>
      ) : null}

      {/* Document -------------------------------------------------- */}
      <Card className="print:shadow-none print:ring-0">
        <CardBody className="p-6 sm:p-8">
          {/* Letterhead */}
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6">
            <div>
              <Image
                src="/ltek-logo.svg"
                alt="LTEK Diagnostics"
                width={180}
                height={48}
              />
              <p className="mt-3 text-sm text-slate-600">
                {settings.address.line1}
                <br />
                {settings.address.city}, {settings.address.state}{' '}
                {settings.address.zip}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {formatPhone(settings.phone)} · {settings.email}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Invoice
              </p>
              <p className="tabular text-2xl font-semibold text-slate-900">
                {invoice.invoiceNumber}
              </p>
              <div className="mt-2 flex justify-end">
                <InvoiceStatusBadge status={invoice.status} />
              </div>
            </div>
          </div>

          {/* Parties */}
          <div className="grid grid-cols-1 gap-6 border-b border-slate-200 py-6 sm:grid-cols-3">
            <div>
              <SectionTitle>Bill to</SectionTitle>
              {fleet ? (
                <>
                  <p className="font-medium text-slate-900">{fleet.name}</p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {fleet.address.line1}
                    <br />
                    {fleet.address.city}, {fleet.address.state} {fleet.address.zip}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    DOT {fleet.dotNumber}
                  </p>
                </>
              ) : (
                <p className="text-sm text-slate-500">—</p>
              )}
            </div>

            <div>
              <SectionTitle>Equipment</SectionTitle>
              {unit ? (
                <>
                  <p className="font-medium text-slate-900">
                    Unit {unit.unitNumber}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {unit.year} {unit.make} {unit.model}
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-500">
                    VIN {unit.vin}
                  </p>
                </>
              ) : (
                <p className="text-sm text-slate-500">—</p>
              )}
              {job ? (
                <Link
                  href={`/jobs/${job.id}`}
                  className="no-print mt-1 inline-block text-sm font-medium text-ltek-700 hover:text-ltek-800"
                >
                  {job.jobNumber}
                </Link>
              ) : null}
            </div>

            <div>
              <SectionTitle>Terms</SectionTitle>
              <dl className="space-y-1 text-sm">
                <Line label="Issued" value={shortDate(invoice.issuedAt)} />
                <Line label="Due" value={shortDate(invoice.dueAt)} />
                <Line
                  label="Payment terms"
                  value={BILLING_TERMS_LABELS[invoice.terms]}
                />
                {invoice.poNumber ? (
                  <Line label="PO number" value={invoice.poNumber} />
                ) : null}
              </dl>
            </div>
          </div>

          {/* Lines */}
          <div className="py-6">
            {grouped.map((group) => (
              <div key={group.kind} className="mb-5 last:mb-0">
                <SectionTitle>{LINE_KIND_LABELS[group.kind]}</SectionTitle>
                <table className="w-full text-sm">
                  <tbody>
                    {group.lines.map((line) => (
                      <tr key={line.id} className="border-b border-slate-100">
                        <td className="py-2.5 pr-4">
                          <p className="text-slate-800">{line.description}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {line.hours !== undefined && line.rate !== undefined
                              ? `${line.hours} hrs × ${money(line.rate)}/hr`
                              : line.quantity !== undefined &&
                                  line.unitPrice !== undefined
                                ? `${line.quantity} × ${money(line.unitPrice)}`
                                : 'Flat charge'}
                          </p>
                        </td>
                        <td className="tabular w-28 py-2.5 text-right font-medium text-slate-900">
                          {money(line.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          {/* No Fix No Fee */}
          {invoice.noFixNoFee?.applied ? (
            <div className="mb-6 rounded-lg border-l-4 border-amber-500 bg-amber-50 p-4">
              <p className="font-semibold text-amber-900">
                No Fix, No Fee applied — {money(invoice.noFixNoFee.waivedAmount)}{' '}
                waived
              </p>
              <p className="mt-1 text-sm text-amber-800">
                {invoice.noFixNoFee.reason}
              </p>
              <p className="mt-2 text-xs text-amber-700">
                If we cannot identify the fault during diagnosis, you do not pay for
                it. That is LTEK&apos;s guarantee.
              </p>
            </div>
          ) : null}

          {/* Totals */}
          <div className="flex justify-end border-t border-slate-200 pt-5">
            <dl className="w-full max-w-xs space-y-1.5">
              <Line label="Subtotal" value={money(invoice.subtotal)} />
              <Line label="Tax" value={money(invoice.tax)} />
              <div className="flex items-baseline justify-between border-t border-slate-200 pt-2">
                <dt className="font-semibold text-slate-900">Total</dt>
                <dd className="tabular text-lg font-semibold text-slate-900">
                  {money(invoice.total)}
                </dd>
              </div>
              <Line label="Paid" value={money(invoice.amountPaid)} />
              <div className="flex items-baseline justify-between border-t border-slate-200 pt-2">
                <dt className="font-semibold text-slate-900">Balance due</dt>
                <dd
                  className={cn(
                    'tabular text-lg font-semibold',
                    invoice.balance > 0 ? 'text-red-600' : 'text-emerald-700',
                  )}
                >
                  {money(invoice.balance)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Payments */}
          {invoice.payments.length > 0 ? (
            <div className="mt-6 border-t border-slate-200 pt-5">
              <SectionTitle>Payments received</SectionTitle>
              <ul className="space-y-1.5">
                {invoice.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="text-slate-600">
                      {shortDate(payment.receivedAt)} ·{' '}
                      {PAYMENT_METHOD_LABELS[payment.method]}
                      {payment.reference ? ` · ref ${payment.reference}` : ''}
                    </span>
                    <span className="tabular font-medium text-slate-900">
                      {money(payment.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {invoice.statementId ? (
            <p className="mt-6 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
              This invoice is billed on {fleet?.name}&apos;s consolidated monthly
              statement rather than collected individually.{' '}
              <Link
                href="/statements"
                className="no-print font-medium text-ltek-700 hover:text-ltek-800"
              >
                View statements
              </Link>
            </p>
          ) : null}

          <p className="mt-6 border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
            {settings.name} · {settings.tagline} · {settings.website}
          </p>
        </CardBody>
      </Card>

      {/* Payment modal --------------------------------------------- */}
      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="Record a payment"
        subtitle={`${invoice.invoiceNumber} · balance ${money(invoice.balance)}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPayOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={saving}
              disabled={!amountValid}
              onClick={handleRecordPayment}
            >
              Record payment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <TextInput
            label="Amount"
            type="number"
            step="0.01"
            min="0"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            hint={`Balance ${money(invoice.balance)}`}
          />
          <Select
            label="Method"
            value={method}
            onChange={(event) => setMethod(event.target.value as PaymentMethod)}
          >
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((key) => (
              <option key={key} value={key}>
                {PAYMENT_METHOD_LABELS[key]}
              </option>
            ))}
          </Select>
          <TextInput
            label="Reference"
            placeholder="Check number, card last 4, ACH trace"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
          {!amountValid && amount !== '' ? (
            <p className="text-sm text-red-600">Enter an amount greater than zero.</p>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="tabular font-medium text-slate-900">{value}</dd>
    </div>
  );
}
