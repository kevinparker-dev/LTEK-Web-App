'use client';

import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Minus,
  X,
} from 'lucide-react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { StickyActionBar, TechPageHeader } from '@/components/tech/Bits';
import { EmptyState } from '@/components/shared/Chrome';
import { Card } from '@/components/ui/Card';
import { EVIDENCE_PHOTOS } from '@/data';
import { cn } from '@/lib/cn';
import { INSPECTION_TYPE_LABELS } from '@/lib/constants';
import { inspectionSummary } from '@/lib/metrics';
import { byId, delay, useDemo } from '@/lib/store';
import type {
  Attachment,
  InspectionResult,
  InspectionTemplateItem,
  ItemCondition,
} from '@/lib/types';

export default function TechInspectionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const inspections = useDemo((s) => s.inspections);
  const templates = useDemo((s) => s.templates);
  const setInspectionResult = useDemo((s) => s.setInspectionResult);
  const completeInspection = useDemo((s) => s.completeInspection);

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [blocked, setBlocked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  /** Cycles the stock evidence images so repeat photos are not identical. */
  const photoSeq = useRef(0);

  const job = jobs.find((item) => item.id === params.id);
  const inspection = inspections.find((item) => item.jobId === params.id);
  const template = inspection ? byId(templates, inspection.templateId) : undefined;
  const unit = job ? byId(units, job.unitId) : undefined;

  // Built on each render; the React Compiler memoizes it for us.
  const resultByItem = new Map<string, InspectionResult>();
  inspection?.results.forEach((result) => {
    resultByItem.set(result.itemId, result);
  });

  if (!job || !inspection || !template) {
    return (
      <Card>
        <EmptyState
          icon={<ClipboardCheck className="size-5" />}
          title="No inspection on this job"
          description="This repair order has no inspection template attached."
        />
      </Card>
    );
  }

  const summary = inspectionSummary(inspection);
  const reviewed = summary.total - summary.na;
  const done = Boolean(inspection.completedAt);

  /** Fail items that still need a photo before the inspection can be closed. */
  const missingPhotos = template.sections
    .flatMap((section) => section.items)
    .filter((item) => {
      const result = resultByItem.get(item.id);
      return (
        item.requiresPhotoWhenFailed &&
        result?.condition === 'fail' &&
        result.attachments.length === 0
      );
    });

  function setCondition(itemId: string, condition: ItemCondition) {
    setInspectionResult(inspection!.id, itemId, { condition });
    setBlocked((current) => current.filter((id) => id !== itemId));
  }

  function addPhoto(itemId: string, label: string) {
    const existing = resultByItem.get(itemId)?.attachments ?? [];
    photoSeq.current += 1;
    const attachment: Attachment = {
      id: `att-tech-${itemId}-${photoSeq.current}`,
      kind: 'photo',
      url: EVIDENCE_PHOTOS[photoSeq.current % EVIDENCE_PHOTOS.length]!,
      caption: label,
      capturedAt: new Date().toISOString(),
      capturedByStaffId: inspection!.techId,
    };
    setInspectionResult(inspection!.id, itemId, {
      attachments: [...existing, attachment],
    });
    setBlocked((current) => current.filter((id) => id !== itemId));
  }

  async function handleComplete() {
    if (missingPhotos.length > 0) {
      setBlocked(missingPhotos.map((item) => item.id));
      const first = missingPhotos[0]!;
      document
        .getElementById(`item-${first.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSaving(true);
    await delay();
    completeInspection(inspection!.id);
    setSaving(false);
    router.push(`/tech/jobs/${job!.id}`);
  }

  return (
    <div className="pb-28">
      <TechPageHeader
        title={INSPECTION_TYPE_LABELS[inspection.type]}
        subtitle={
          unit
            ? `Unit ${unit.unitNumber} · ${unit.year} ${unit.make} ${unit.model}`
            : job.jobNumber
        }
        backHref={`/tech/jobs/${job.id}`}
        backLabel="Job"
      />

      {/* Sticky progress ------------------------------------------- */}
      <div className="sticky top-0 z-20 -mx-4 mb-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <p className="tabular text-sm font-semibold text-slate-900">
            {reviewed} / {summary.total} reviewed
          </p>
          <div className="flex items-center gap-3 text-sm font-semibold">
            <span className="text-green-700">{summary.pass}</span>
            <span className="text-amber-700">{summary.attention}</span>
            <span className="text-red-700">{summary.fail}</span>
          </div>
        </div>
        <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-green-500"
            style={{ width: `${(summary.pass / summary.total) * 100}%` }}
          />
          <div
            className="bg-amber-500"
            style={{ width: `${(summary.attention / summary.total) * 100}%` }}
          />
          <div
            className="bg-red-500"
            style={{ width: `${(summary.fail / summary.total) * 100}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          Everything starts as a pass — only touch what is wrong.
        </p>
      </div>

      {/* Sections --------------------------------------------------- */}
      <div className="space-y-3">
        {template.sections.map((section) => {
          const isCollapsed = collapsed[section.id] ?? false;
          const sectionResults = section.items.map((item) =>
            resultByItem.get(item.id),
          );
          const issues = sectionResults.filter(
            (result) =>
              result?.condition === 'fail' || result?.condition === 'attention',
          ).length;

          return (
            <Card key={section.id}>
              <button
                type="button"
                onClick={() =>
                  setCollapsed((current) => ({
                    ...current,
                    [section.id]: !isCollapsed,
                  }))
                }
                className="flex min-h-14 w-full items-center gap-3 px-4 text-left"
              >
                <ChevronDown
                  className={cn(
                    'size-5 shrink-0 text-slate-400 transition-transform',
                    isCollapsed && '-rotate-90',
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-900">
                    {section.name}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {section.items.length} checks
                    {issues > 0 ? ` · ${issues} flagged` : ''}
                  </span>
                </span>
                {issues > 0 ? (
                  <span className="tabular shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                    {issues}
                  </span>
                ) : (
                  <CheckCircle2 className="size-5 shrink-0 text-green-500" />
                )}
              </button>

              {!isCollapsed ? (
                <ul className="divide-y divide-slate-100 border-t border-slate-200">
                  {section.items.map((item) => {
                    const result = resultByItem.get(item.id);
                    if (!result) return null;
                    return (
                      <ItemRow
                        key={item.id}
                        item={item}
                        result={result}
                        blocked={blocked.includes(item.id)}
                        readOnly={done}
                        onCondition={(condition) => setCondition(item.id, condition)}
                        onNote={(note) =>
                          setInspectionResult(inspection.id, item.id, { note })
                        }
                        onMeasure={(value) =>
                          setInspectionResult(inspection.id, item.id, {
                            measuredValue: value,
                          })
                        }
                        onPhoto={() => addPhoto(item.id, item.label)}
                      />
                    );
                  })}
                </ul>
              ) : null}
            </Card>
          );
        })}
      </div>

      {/* Complete --------------------------------------------------- */}
      <StickyActionBar>
        {done ? (
          <div className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-50 text-base font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <CheckCircle2 className="size-5" />
            Inspection complete
          </div>
        ) : (
          <>
            {blocked.length > 0 ? (
              <p className="mb-2 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
                <AlertTriangle className="size-4 shrink-0" />
                {blocked.length} failed{' '}
                {blocked.length === 1 ? 'item needs' : 'items need'} a photo before
                you can finish.
              </p>
            ) : null}
            <button
              type="button"
              onClick={handleComplete}
              disabled={saving}
              className={cn(
                'flex min-h-14 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white shadow-sm transition-colors',
                saving ? 'bg-ltek-400' : 'bg-ltek-600 active:bg-ltek-700',
              )}
            >
              <ClipboardCheck className="size-5" />
              {saving ? 'Saving…' : 'Complete inspection'}
            </button>
          </>
        )}
      </StickyActionBar>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ItemRow({
  item,
  result,
  blocked,
  readOnly,
  onCondition,
  onNote,
  onMeasure,
  onPhoto,
}: {
  item: InspectionTemplateItem;
  result: InspectionResult;
  blocked: boolean;
  readOnly: boolean;
  onCondition: (condition: ItemCondition) => void;
  onNote: (note: string) => void;
  onMeasure: (value: number) => void;
  onPhoto: () => void;
}) {
  const flagged = result.condition === 'fail' || result.condition === 'attention';

  const outOfSpec =
    item.measurement &&
    result.measuredValue !== undefined &&
    ((item.measurement.min !== undefined &&
      result.measuredValue < item.measurement.min) ||
      (item.measurement.max !== undefined &&
        result.measuredValue > item.measurement.max));

  return (
    <li
      id={`item-${item.id}`}
      className={cn(
        'px-4 py-3',
        blocked && 'bg-red-50 ring-2 ring-red-400 ring-inset',
      )}
    >
      <p className="text-[15px] font-medium text-slate-900">{item.label}</p>

      {/* Condition buttons */}
      <div className="mt-2.5 grid grid-cols-4 gap-1.5">
        <ConditionButton
          active={result.condition === 'pass'}
          disabled={readOnly}
          onClick={() => onCondition('pass')}
          activeClass="bg-green-600 text-white"
          icon={<Check className="size-5" />}
          label="Pass"
        />
        <ConditionButton
          active={result.condition === 'attention'}
          disabled={readOnly}
          onClick={() => onCondition('attention')}
          activeClass="bg-amber-500 text-white"
          icon={<AlertTriangle className="size-5" />}
          label="Watch"
        />
        <ConditionButton
          active={result.condition === 'fail'}
          disabled={readOnly}
          onClick={() => onCondition('fail')}
          activeClass="bg-red-600 text-white"
          icon={<X className="size-5" />}
          label="Fail"
        />
        <ConditionButton
          active={result.condition === 'na'}
          disabled={readOnly}
          onClick={() => onCondition('na')}
          activeClass="bg-slate-600 text-white"
          icon={<Minus className="size-5" />}
          label="N/A"
        />
      </div>

      {/* Measurement */}
      {item.measurement ? (
        <div className="mt-2.5 flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            disabled={readOnly}
            value={result.measuredValue ?? ''}
            onChange={(event) => onMeasure(Number(event.target.value))}
            placeholder="—"
            className={cn(
              'tabular h-11 w-24 rounded-lg px-3 text-base ring-1 focus:ring-2 focus:ring-ltek-500',
              outOfSpec
                ? 'bg-red-50 font-semibold text-red-700 ring-red-300'
                : 'ring-slate-300',
            )}
          />
          <span className="text-sm text-slate-500">
            {item.measurement.unit} · spec{' '}
            {item.measurement.min !== undefined
              ? `min ${item.measurement.min}`
              : ''}
            {item.measurement.min !== undefined && item.measurement.max !== undefined
              ? ' / '
              : ''}
            {item.measurement.max !== undefined
              ? `max ${item.measurement.max}`
              : ''}
          </span>
          {outOfSpec ? (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
              Out of spec
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Note + photo, only once flagged */}
      {flagged ? (
        <div className="mt-2.5 space-y-2">
          <textarea
            rows={2}
            disabled={readOnly}
            value={result.note ?? ''}
            onChange={(event) => onNote(event.target.value)}
            placeholder="What did you see?"
            className="w-full resize-none rounded-lg px-3 py-2 text-base ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
          />

          {result.attachments.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {result.attachments.map((attachment) => (
                <div
                  key={attachment.id}
                  className="relative h-20 w-24 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200"
                >
                  <Image
                    src={attachment.url}
                    alt={attachment.caption ?? 'Inspection photo'}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          ) : null}

          {!readOnly ? (
            <button
              type="button"
              onClick={onPhoto}
              className={cn(
                'flex min-h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors',
                item.requiresPhotoWhenFailed &&
                  result.condition === 'fail' &&
                  result.attachments.length === 0
                  ? 'bg-red-600 text-white active:bg-red-700'
                  : 'bg-slate-900 text-white active:bg-slate-800',
              )}
            >
              <Camera className="size-5" />
              {result.attachments.length === 0 ? 'Add photo' : 'Add another photo'}
              {item.requiresPhotoWhenFailed && result.condition === 'fail'
                ? ' (required)'
                : ''}
            </button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function ConditionButton({
  active,
  disabled,
  onClick,
  activeClass,
  icon,
  label,
}: {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  activeClass: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-semibold transition-colors',
        active
          ? activeClass
          : 'bg-white text-slate-500 ring-1 ring-slate-300 active:bg-slate-100',
        disabled && 'opacity-60',
      )}
    >
      {icon}
      {label}
    </button>
  );
}
