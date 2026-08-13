'use client';

import {
  Check,
  CheckCircle2,
  ChevronDown,
  Phone,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { SignaturePad } from '@/components/approval/SignaturePad';
import { EmptyState } from '@/components/shared/Chrome';
import { ConditionPill, PhotoGrid } from '@/components/shared/Domain';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { CONDITION_CONFIG, INSPECTION_TYPE_LABELS } from '@/lib/constants';
import { money, phone as formatPhone } from '@/lib/format';
import { inspectionSummary } from '@/lib/metrics';
import { byId, delay, useDemo } from '@/lib/store';
import type { ApprovalSignature, EstimateLine } from '@/lib/types';

type SignMethod = 'typed' | 'drawn' | 'uploaded';

export default function ApprovalPage() {
  const params = useParams<{ token: string }>();
  const jobId = params.token;

  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const fleets = useDemo((s) => s.fleets);
  const contacts = useDemo((s) => s.contacts);
  const staff = useDemo((s) => s.staff);
  const estimates = useDemo((s) => s.estimates);
  const inspections = useDemo((s) => s.inspections);
  const templates = useDemo((s) => s.templates);
  const sessions = useDemo((s) => s.diagnosticSessions);
  const approvals = useDemo((s) => s.approvals);
  const settings = useDemo((s) => s.settings);
  const submitApproval = useDemo((s) => s.submitApproval);

  const job = jobs.find((item) => item.id === jobId);
  const estimate = estimates.find((item) => item.jobId === jobId);

  const [decisions, setDecisions] = useState<Record<string, 'approved' | 'declined'>>(
    {},
  );
  const [method, setMethod] = useState<SignMethod>('typed');
  const [typedName, setTypedName] = useState('');
  const [drawnSignature, setDrawnSignature] = useState<string | null>(null);
  const [uploadedSignature, setUploadedSignature] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showAllChecks, setShowAllChecks] = useState(false);

  const existingApproval = approvals.find((item) => item.jobId === jobId);

  const unit = job ? byId(units, job.unitId) : undefined;
  const fleet = job ? byId(fleets, job.fleetId) : undefined;
  const contact = job ? byId(contacts, job.contactId) : undefined;
  const advisor = job ? byId(staff, job.advisorId) : undefined;
  const session = sessions.find((item) => item.jobId === jobId);
  const inspection = inspections.find((item) => item.jobId === jobId);
  const template = inspection ? byId(templates, inspection.templateId) : undefined;

  // Everything defaults to approved — declining is the deliberate action.
  const effective = useMemo(() => {
    const map: Record<string, 'approved' | 'declined'> = {};
    estimate?.lines.forEach((line) => {
      map[line.id] = decisions[line.id] ?? 'approved';
    });
    return map;
  }, [estimate, decisions]);

  const approvedTotal = useMemo(() => {
    if (!estimate) return 0;
    return (
      Math.round(
        estimate.lines
          .filter((line) => effective[line.id] === 'approved')
          .reduce((sum, line) => sum + line.total, 0) * 100,
      ) / 100
    );
  }, [estimate, effective]);

  const approvedCount = estimate
    ? estimate.lines.filter((line) => effective[line.id] === 'approved').length
    : 0;

  const signatureValue =
    method === 'typed'
      ? typedName.trim()
      : method === 'drawn'
        ? drawnSignature
        : uploadedSignature;

  const signedName =
    method === 'typed' ? typedName.trim() : (contact?.name ?? typedName.trim());

  const canSubmit = Boolean(signatureValue) && Boolean(signedName);

  if (!job || !estimate) {
    return (
      <Card>
        <EmptyState
          icon={<Truck className="size-5" />}
          title="This approval link is no longer valid"
          description="The estimate may have been withdrawn. Call LTEK Diagnostics on (619) 848-0459 and we will help."
        />
      </Card>
    );
  }

  if (existingApproval) {
    return <AlreadySigned name={existingApproval.signature.signedName} total={existingApproval.approvedTotal} jobId={job.id} />;
  }

  async function handleSubmit() {
    if (!canSubmit || !estimate) return;
    setSubmitting(true);
    await delay(900);

    const signature: ApprovalSignature = {
      method,
      value: signatureValue!,
      signedName,
    };

    submitApproval({
      jobId: job!.id,
      decisions: estimate.lines.map((line) => ({
        lineId: line.id,
        decision: effective[line.id]!,
      })),
      signature,
    });
    setSubmitting(false);
  }

  function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUploadedSignature(String(reader.result));
    reader.readAsDataURL(file);
  }

  const summary = inspection ? inspectionSummary(inspection) : null;
  const itemLabel = new Map(
    template?.sections
      .flatMap((section) => section.items)
      .map((item) => [item.id, item.label]) ?? [],
  );

  const recommended = estimate.lines.filter((l) => l.category === 'recommended');
  const optional = estimate.lines.filter((l) => l.category === 'optional');

  return (
    <div className="space-y-5">
      {/* Truck header ----------------------------------------------- */}
      <Card>
        <CardBody className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wider text-ltek-700 uppercase">
              Estimate for your approval
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">
              Unit {unit?.unitNumber}
            </h1>
            <p className="mt-0.5 text-slate-600">
              {unit?.year} {unit?.make} {unit?.model}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {fleet?.name} · {job.jobNumber}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Your advisor</p>
            <p className="mt-0.5 font-medium text-slate-900">{advisor?.name}</p>
            <a
              href={`tel:${settings.phone}`}
              className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-ltek-700"
            >
              <Phone className="size-3.5" />
              {formatPhone(settings.phone)}
            </a>
          </div>
        </CardBody>
      </Card>

      {/* What the driver reported ----------------------------------- */}
      <Card>
        <CardHeader title="What you told us" />
        <CardBody>
          <p className="text-[15px] leading-relaxed text-slate-800">
            “{job.complaint}”
          </p>
        </CardBody>
      </Card>

      {/* What we found ---------------------------------------------- */}
      {session?.rootCause ? (
        <Card>
          <CardHeader
            title="What we found"
            subtitle={`Diagnosed with factory software in ${settings.diagnosticSLAMinutes} minutes or less`}
          />
          <CardBody className="space-y-3">
            <div className="rounded-lg border-l-4 border-ltek-500 bg-ltek-50/60 p-3">
              <p className="text-sm leading-relaxed text-slate-800">
                {session.rootCause}
              </p>
            </div>
            {session.attachments.length > 0 ? (
              <PhotoGrid attachments={session.attachments} size="md" />
            ) : null}
          </CardBody>
        </Card>
      ) : null}

      {/* Inspection summary ------------------------------------------ */}
      {inspection && summary && template ? (
        <Card>
          <CardHeader
            title={INSPECTION_TYPE_LABELS[inspection.type]}
            subtitle={`We checked ${summary.total} points on your truck`}
          />
          <CardBody>
            <div className="flex flex-wrap gap-2">
              <SummaryChip
                label={`${summary.pass} passed`}
                tone="bg-green-50 text-green-700 ring-green-200"
                dot={CONDITION_CONFIG.pass.dot}
              />
              {summary.attention > 0 ? (
                <SummaryChip
                  label={`${summary.attention} need attention`}
                  tone="bg-amber-50 text-amber-800 ring-amber-200"
                  dot={CONDITION_CONFIG.attention.dot}
                />
              ) : null}
              {summary.fail > 0 ? (
                <SummaryChip
                  label={`${summary.fail} failed`}
                  tone="bg-red-50 text-red-700 ring-red-200"
                  dot={CONDITION_CONFIG.fail.dot}
                />
              ) : null}
            </div>

            <p className="mt-3 text-sm text-slate-600">
              {summary.pass} of {summary.total} checks were fine. Below is
              everything we looked at — not just the problems.
            </p>

            <button
              type="button"
              onClick={() => setShowAllChecks((value) => !value)}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-ltek-700"
            >
              <ChevronDown
                className={cn(
                  'size-4 transition-transform',
                  showAllChecks && 'rotate-180',
                )}
              />
              {showAllChecks ? 'Hide the full checklist' : 'See the full checklist'}
            </button>

            {showAllChecks ? (
              <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {inspection.results.map((result) => (
                  <li
                    key={result.itemId}
                    className="flex items-center justify-between gap-3 px-3 py-2"
                  >
                    <span className="min-w-0 text-sm text-slate-700">
                      {itemLabel.get(result.itemId) ?? result.itemId}
                    </span>
                    <ConditionPill condition={result.condition} size="sm" />
                  </li>
                ))}
              </ul>
            ) : null}
          </CardBody>
        </Card>
      ) : null}

      {/* Decisions --------------------------------------------------- */}
      <div>
        <h2 className="mb-1 text-lg font-semibold text-slate-900">
          Approve the work
        </h2>
        <p className="mb-3 text-sm text-slate-600">
          Everything starts approved. Tap Decline on anything you would rather
          not do today — you can approve each item separately.
        </p>

        <div className="space-y-3">
          {recommended.map((line) => (
            <LineDecisionCard
              key={line.id}
              line={line}
              decision={effective[line.id]!}
              onChange={(value) =>
                setDecisions((prev) => ({ ...prev, [line.id]: value }))
              }
            />
          ))}
        </div>

        {optional.length > 0 ? (
          <>
            <h3 className="mt-6 mb-1 text-base font-semibold text-slate-900">
              Optional — can wait
            </h3>
            <p className="mb-3 text-sm text-slate-600">
              Wearing but still serviceable. Declining these is fine; we will
              keep them on record for next time.
            </p>
            <div className="space-y-3">
              {optional.map((line) => (
                <LineDecisionCard
                  key={line.id}
                  line={line}
                  decision={effective[line.id]!}
                  onChange={(value) =>
                    setDecisions((prev) => ({ ...prev, [line.id]: value }))
                  }
                />
              ))}
            </div>
          </>
        ) : null}
      </div>

      {/* Signature --------------------------------------------------- */}
      <Card>
        <CardHeader
          title="Authorise the work"
          subtitle="Your signature authorises LTEK to carry out the approved items"
          icon={<ShieldCheck className="size-4" />}
        />
        <CardBody className="space-y-4">
          <div className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5">
            {(
              [
                ['typed', 'Type it'],
                ['drawn', 'Draw it'],
                ['uploaded', 'Upload'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMethod(value)}
                className={cn(
                  'flex-1 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                  method === value
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {method === 'typed' ? (
            <div>
              <label
                htmlFor="signed-name"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Full name
              </label>
              <input
                id="signed-name"
                value={typedName}
                onChange={(event) => setTypedName(event.target.value)}
                placeholder={contact?.name ?? 'Your full name'}
                className="w-full rounded-lg px-3 py-3 text-base ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
              />
              {typedName.trim() ? (
                <div className="mt-3 rounded-xl border-2 border-dashed border-slate-300 bg-white py-5">
                  <p
                    className="text-center text-3xl text-slate-800"
                    style={{ fontFamily: 'cursive' }}
                  >
                    {typedName}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {method === 'drawn' ? <SignaturePad onChange={setDrawnSignature} /> : null}

          {method === 'uploaded' ? (
            <div>
              <input
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-ltek-600 file:px-4 file:py-2.5 file:text-sm file:font-medium file:text-white hover:file:bg-ltek-700"
              />
              {uploadedSignature ? (
                <div className="mt-3 rounded-xl border-2 border-dashed border-slate-300 bg-white p-3">
                  <Image
                    src={uploadedSignature}
                    alt="Uploaded signature"
                    width={320}
                    height={120}
                    unoptimized
                    className="mx-auto h-24 w-auto object-contain"
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </CardBody>
      </Card>

      {/* Sticky total ------------------------------------------------ */}
      <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:px-5 sm:shadow-lg">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">
              Approving {approvedCount} of {estimate.lines.length} items
            </p>
            <p className="tabular text-2xl font-semibold text-slate-900">
              {money(approvedTotal)}
            </p>
            <p className="text-xs text-slate-400">
              Plus tax at checkout · estimate {estimate.estimateNumber}
            </p>
          </div>
          <Button
            variant="primary"
            size="lg"
            loading={submitting}
            disabled={!canSubmit}
            onClick={handleSubmit}
          >
            Approve &amp; sign
          </Button>
        </div>
        {!canSubmit ? (
          <p className="mt-2 text-xs text-slate-500">
            Add your signature above to authorise the work.
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function LineDecisionCard({
  line,
  decision,
  onChange,
}: {
  line: EstimateLine;
  decision: 'approved' | 'declined';
  onChange: (value: 'approved' | 'declined') => void;
}) {
  return (
    <div
      className={cn(
        'rounded-xl bg-white p-4 ring-1 transition-colors',
        decision === 'approved'
          ? 'ring-emerald-200'
          : 'bg-slate-50 ring-slate-200',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'font-medium',
              decision === 'approved'
                ? 'text-slate-900'
                : 'text-slate-500 line-through',
            )}
          >
            {line.description}
          </p>
          {line.detail ? (
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {line.detail}
            </p>
          ) : null}
        </div>
        <p
          className={cn(
            'tabular shrink-0 text-lg font-semibold',
            decision === 'approved' ? 'text-slate-900' : 'text-slate-400',
          )}
        >
          {money(line.total)}
        </p>
      </div>

      {line.attachments.length > 0 ? (
        <div className="mt-3">
          <PhotoGrid attachments={line.attachments} size="md" />
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChange('approved')}
          className={cn(
            'flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors',
            decision === 'approved'
              ? 'bg-emerald-600 text-white'
              : 'bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-slate-50',
          )}
        >
          <Check className="size-4" />
          Approve
        </button>
        <button
          type="button"
          onClick={() => onChange('declined')}
          className={cn(
            'flex h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors',
            decision === 'declined'
              ? 'bg-slate-700 text-white'
              : 'bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-slate-50',
          )}
        >
          <X className="size-4" />
          Decline
        </button>
      </div>
    </div>
  );
}

function SummaryChip({
  label,
  tone,
  dot,
}: {
  label: string;
  tone: string;
  dot: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset',
        tone,
      )}
    >
      <span className={cn('size-2 rounded-full', dot)} />
      {label}
    </span>
  );
}

function AlreadySigned({
  name,
  total,
  jobId,
}: {
  name: string;
  total: number;
  jobId: string;
}) {
  return (
    <Card>
      <CardBody className="py-10 text-center">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-emerald-50">
          <CheckCircle2 className="size-7 text-emerald-600" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900">
          Thank you, {name}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-slate-600">
          Your approval is recorded and the work is queued. We will text you as
          soon as the truck is finished and road tested.
        </p>
        <p className="tabular mt-4 text-2xl font-semibold text-slate-900">
          {money(total)}
        </p>
        <p className="text-sm text-slate-500">approved</p>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link
            href="/portal"
            className="inline-flex h-11 items-center rounded-lg bg-ltek-600 px-5 text-sm font-medium text-white hover:bg-ltek-700"
          >
            Go to your fleet portal
          </Link>
          <Link
            href={`/jobs/${jobId}`}
            className="inline-flex h-11 items-center rounded-lg bg-white px-5 text-sm font-medium text-slate-700 ring-1 shadow-sm ring-slate-300 hover:bg-slate-50"
          >
            View in the shop system
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}
