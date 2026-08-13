'use client';

import {
  Activity,
  CheckCircle2,
  Plus,
  Search,
  Stethoscope,
  X,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '@/components/shared/Chrome';
import { DiagnosticSLA, FaultCodeChip } from '@/components/shared/Domain';
import { StickyActionBar, TechPageHeader, TechSectionTitle } from '@/components/tech/Bits';
import { Card } from '@/components/ui/Card';
import { FAULT_CODE_CATALOG, type FaultCodeCatalogEntry } from '@/data';
import { cn } from '@/lib/cn';
import { DIAGNOSTIC_TOOL_LABELS } from '@/lib/constants';
import { diagnosticMinutes, faultCode } from '@/lib/format';
import { byId, delay, useDemo } from '@/lib/store';
import type { DiagnosticTool } from '@/lib/types';

export default function TechDiagnosisPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const jobs = useDemo((s) => s.jobs);
  const units = useDemo((s) => s.units);
  const sessions = useDemo((s) => s.diagnosticSessions);
  const settings = useDemo((s) => s.settings);
  const updateDiagnosis = useDemo((s) => s.updateDiagnosis);
  const completeDiagnosis = useDemo((s) => s.completeDiagnosis);

  const job = jobs.find((item) => item.id === params.id);
  const session = sessions.find((item) => item.jobId === params.id);
  const unit = job ? byId(units, job.unitId) : undefined;

  // Null until the technician changes the selection, at which point the local
  // choice takes over from whatever the session was opened with.
  const [toolOverride, setToolOverride] = useState<DiagnosticTool[] | null>(null);
  const [staged, setStaged] = useState<FaultCodeCatalogEntry[]>([]);
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [, setTick] = useState(0);

  // Keep the elapsed timer honest while the session is still open.
  useEffect(() => {
    if (!session || session.completedAt) return;
    const id = setInterval(() => setTick((value) => value + 1), 30_000);
    return () => clearInterval(id);
  }, [session]);

  const tools = toolOverride ?? session?.toolsUsed ?? [];

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return FAULT_CODE_CATALOG.slice(0, 12);
    return FAULT_CODE_CATALOG.filter((entry) =>
      [
        String(entry.spn),
        String(entry.fmi),
        `spn ${entry.spn}`,
        entry.description,
        entry.system,
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    ).slice(0, 20);
  }, [query]);

  if (!job || !session) {
    return (
      <Card>
        <EmptyState
          icon={<Stethoscope className="size-5" />}
          title="No diagnostic session"
          description="This job was booked as scheduled service, so there is no ECM diagnosis to record."
        />
      </Card>
    );
  }

  const elapsed = diagnosticMinutes(session.startedAt, session.completedAt);
  const done = Boolean(session.completedAt);

  function toggleTool(tool: DiagnosticTool) {
    setToolOverride(
      tools.includes(tool)
        ? tools.filter((item) => item !== tool)
        : [...tools, tool],
    );
  }

  function stage(entry: FaultCodeCatalogEntry) {
    setStaged((current) =>
      current.some((item) => item.spn === entry.spn && item.fmi === entry.fmi)
        ? current
        : [...current, entry],
    );
    setPicking(false);
    setQuery('');
  }

  async function handleComplete() {
    setSaving(true);
    await delay();
    completeDiagnosis(session!.id);
    setSaving(false);
    router.push(`/tech/jobs/${job!.id}`);
  }

  return (
    <div className="pb-28">
      <TechPageHeader
        title="Diagnosis"
        subtitle={
          unit
            ? `Unit ${unit.unitNumber} · ${unit.year} ${unit.make} ${unit.model}`
            : job.jobNumber
        }
        backHref={`/tech/jobs/${job.id}`}
        backLabel="Job"
      />

      {/* Timer ----------------------------------------------------- */}
      <Card className="mb-4">
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Elapsed
            </p>
            <p className="tabular mt-0.5 text-2xl font-bold text-slate-900">
              {elapsed} min
            </p>
          </div>
          <DiagnosticSLA
            minutes={elapsed}
            targetMinutes={settings.diagnosticSLAMinutes}
          />
        </div>
      </Card>

      {/* Complaint ------------------------------------------------- */}
      <Card className="mb-4">
        <div className="px-4 py-3.5">
          <TechSectionTitle>Driver complaint</TechSectionTitle>
          <p className="text-[15px] leading-relaxed text-slate-800">
            “{job.complaint}”
          </p>
        </div>
      </Card>

      {/* Tools ----------------------------------------------------- */}
      <div className="mb-4">
        <TechSectionTitle>Software connected</TechSectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(DIAGNOSTIC_TOOL_LABELS) as DiagnosticTool[]).map((tool) => {
            const active = tools.includes(tool);
            return (
              <button
                key={tool}
                type="button"
                disabled={done}
                onClick={() => toggleTool(tool)}
                className={cn(
                  'min-h-12 rounded-lg px-3 text-sm font-semibold transition-colors',
                  active
                    ? 'bg-ltek-600 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-300 active:bg-slate-100',
                  done && 'opacity-70',
                )}
              >
                {DIAGNOSTIC_TOOL_LABELS[tool]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fault codes ------------------------------------------------ */}
      <div className="mb-4">
        <TechSectionTitle count={session.faultCodes.length + staged.length}>
          Fault codes
        </TechSectionTitle>

        <div className="space-y-2">
          {session.faultCodes.map((code) => (
            <Card key={code.id}>
              <div className="px-4 py-3">
                <FaultCodeChip reading={code} />
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {code.description}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {code.source} · {code.occurrences} counts
                </p>
              </div>
            </Card>
          ))}

          {staged.map((entry) => (
            <Card key={`${entry.spn}-${entry.fmi}`}>
              <div className="px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <FaultCodeChip
                    reading={{
                      spn: entry.spn,
                      fmi: entry.fmi,
                      state: 'active',
                      severity: entry.severity,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setStaged((current) =>
                        current.filter(
                          (item) =>
                            !(item.spn === entry.spn && item.fmi === entry.fmi),
                        ),
                      )
                    }
                    className="rounded-lg p-1.5 text-slate-400 active:bg-slate-100"
                    aria-label="Remove code"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {entry.description}
                </p>
                <p className="mt-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
                  Staged this session — not yet written to the record
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  Usually: {entry.typicalRootCause}
                </p>
              </div>
            </Card>
          ))}
        </div>

        {!done ? (
          <button
            type="button"
            onClick={() => setPicking((value) => !value)}
            className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-semibold text-white active:bg-slate-800"
          >
            <Plus className="size-5" />
            Add a fault code
          </button>
        ) : null}

        {picking ? (
          <Card className="mt-2">
            <div className="border-b border-slate-200 p-3">
              <div className="relative">
                <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="SPN, FMI or description…"
                  className="h-12 w-full rounded-lg pr-3 pl-9 text-base ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
                />
              </div>
            </div>
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {matches.length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-slate-500">
                  No codes match “{query}”.
                </li>
              ) : (
                matches.map((entry) => (
                  <li key={`${entry.spn}-${entry.fmi}`}>
                    <button
                      type="button"
                      onClick={() => stage(entry)}
                      className="w-full px-4 py-3 text-left active:bg-slate-50"
                    >
                      <p className="tabular font-mono text-sm font-semibold text-slate-900">
                        {faultCode(entry.spn, entry.fmi)}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">
                        {entry.description}
                      </p>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </Card>
        ) : null}
      </div>

      {/* Live data --------------------------------------------------- */}
      {session.liveData.length > 0 ? (
        <div className="mb-4">
          <TechSectionTitle>Live data</TechSectionTitle>
          <Card>
            <ul className="divide-y divide-slate-100">
              {session.liveData.map((reading) => (
                <li
                  key={reading.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">
                      {reading.parameter}
                    </p>
                    {reading.expectedRange ? (
                      <p className="text-xs text-slate-500">
                        Expected {reading.expectedRange}
                      </p>
                    ) : null}
                  </div>
                  <span
                    className={cn(
                      'tabular shrink-0 text-sm font-bold',
                      reading.inRange ? 'text-slate-900' : 'text-red-600',
                    )}
                  >
                    {reading.value} {reading.unit}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}

      {/* Tests ------------------------------------------------------- */}
      <div className="mb-4">
        <TechSectionTitle>Tests performed</TechSectionTitle>
        <Card>
          <ul className="divide-y divide-slate-100">
            {session.testsPerformed.map((test) => (
              <li
                key={test}
                className="flex items-start gap-2 px-4 py-2.5 text-sm text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ltek-600" />
                {test}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Findings ---------------------------------------------------- */}
      <div className="mb-4 space-y-3">
        <div>
          <TechSectionTitle>Observations</TechSectionTitle>
          <textarea
            rows={3}
            disabled={done}
            value={session.observations}
            onChange={(event) =>
              updateDiagnosis(session.id, { observations: event.target.value })
            }
            className="w-full resize-none rounded-lg px-3 py-2.5 text-base ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
          />
        </div>

        <div>
          <TechSectionTitle>Root cause</TechSectionTitle>
          <textarea
            rows={3}
            disabled={done}
            value={session.rootCause ?? ''}
            onChange={(event) =>
              updateDiagnosis(session.id, { rootCause: event.target.value })
            }
            placeholder="What is actually wrong with this truck?"
            className="w-full resize-none rounded-lg px-3 py-2.5 text-base ring-1 ring-ltek-300 focus:ring-2 focus:ring-ltek-500"
          />
          <p className="mt-1 text-xs text-slate-500">
            This is what the customer sees first on their approval page.
          </p>
        </div>

        <div>
          <TechSectionTitle>Recommendation</TechSectionTitle>
          <textarea
            rows={3}
            disabled={done}
            value={session.recommendation ?? ''}
            onChange={(event) =>
              updateDiagnosis(session.id, { recommendation: event.target.value })
            }
            placeholder="What should we do about it?"
            className="w-full resize-none rounded-lg px-3 py-2.5 text-base ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
          />
        </div>

        <button
          type="button"
          disabled={done}
          onClick={() =>
            updateDiagnosis(session.id, { noFaultFound: !session.noFaultFound })
          }
          className={cn(
            'flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold transition-colors',
            session.noFaultFound
              ? 'bg-amber-500 text-white'
              : 'bg-white text-slate-600 ring-1 ring-slate-300 active:bg-slate-100',
          )}
        >
          <Activity className="size-5 shrink-0" />
          <span>
            No fault found — apply “No Fix, No Fee”
            <span
              className={cn(
                'mt-0.5 block text-xs font-normal',
                session.noFaultFound ? 'text-white/80' : 'text-slate-500',
              )}
            >
              Waives the diagnostic charge on the invoice
            </span>
          </span>
        </button>
      </div>

      <StickyActionBar>
        {done ? (
          <div className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-50 text-base font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <CheckCircle2 className="size-5" />
            Diagnosis complete
          </div>
        ) : (
          <button
            type="button"
            onClick={handleComplete}
            disabled={saving || !session.rootCause?.trim()}
            className={cn(
              'flex min-h-14 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white shadow-sm transition-colors',
              saving || !session.rootCause?.trim()
                ? 'bg-ltek-400'
                : 'bg-ltek-600 active:bg-ltek-700',
            )}
          >
            <Stethoscope className="size-5" />
            {saving ? 'Saving…' : 'Complete diagnosis'}
          </button>
        )}
        {!done && !session.rootCause?.trim() ? (
          <p className="mt-2 text-center text-xs text-slate-500">
            Record a root cause before completing.
          </p>
        ) : null}
      </StickyActionBar>
    </div>
  );
}
