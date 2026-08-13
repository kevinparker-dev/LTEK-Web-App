'use client';

import { ArrowLeft, Info, MessageSquare } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Composer } from '@/components/messages/Composer';
import { Conversation } from '@/components/messages/Conversation';
import { JobContextPanel } from '@/components/messages/JobContextPanel';
import { ThreadList } from '@/components/messages/ThreadList';
import type { TemplateContext } from '@/components/messages/placeholders';
import { EmptyState, PageHeader } from '@/components/shared/Chrome';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { pluralize } from '@/lib/format';
import { indexById, useDemo } from '@/lib/store';
import type { ID } from '@/lib/types';

export default function MessagesPage() {
  const threads = useDemo((s) => s.threads);
  const fleets = useDemo((s) => s.fleets);
  const contacts = useDemo((s) => s.contacts);
  const units = useDemo((s) => s.units);
  const jobs = useDemo((s) => s.jobs);
  const invoices = useDemo((s) => s.invoices);
  const inspections = useDemo((s) => s.inspections);
  const staff = useDemo((s) => s.staff);
  const messageTemplates = useDemo((s) => s.messageTemplates);
  const markThreadRead = useDemo((s) => s.markThreadRead);

  const [selectedId, setSelectedId] = useState<ID | null>(null);
  const [query, setQuery] = useState('');

  const fleetIndex = useMemo(() => indexById(fleets), [fleets]);
  const contactIndex = useMemo(() => indexById(contacts), [contacts]);
  const unitIndex = useMemo(() => indexById(units), [units]);
  const jobIndex = useMemo(() => indexById(jobs), [jobs]);
  const staffIndex = useMemo(() => indexById(staff), [staff]);

  const sorted = useMemo(
    () =>
      [...threads].sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() -
          new Date(a.lastMessageAt).getTime(),
      ),
    [threads],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (needle === '') return sorted;
    return sorted.filter((thread) => {
      const fleet = fleetIndex.get(thread.fleetId);
      const contact = contactIndex.get(thread.contactId);
      return [
        fleet?.name,
        contact?.name,
        ...thread.messages.map((message) => message.body),
      ]
        .filter((value): value is string => Boolean(value))
        .some((value) => value.toLowerCase().includes(needle));
    });
  }, [sorted, query, fleetIndex, contactIndex]);

  const selected = useMemo(
    () => threads.find((thread) => thread.id === selectedId),
    [threads, selectedId],
  );

  const unreadCount = useMemo(
    () => threads.reduce((sum, thread) => sum + thread.unreadCount, 0),
    [threads],
  );

  const job = selected?.jobId ? jobIndex.get(selected.jobId) : undefined;
  const unit = job ? unitIndex.get(job.unitId) : undefined;
  const fleet = selected ? fleetIndex.get(selected.fleetId) : undefined;
  const contact = selected ? contactIndex.get(selected.contactId) : undefined;

  const templateContext: TemplateContext = useMemo(
    () => ({
      unit,
      fleet,
      contact,
      job,
      invoice: job?.invoiceId
        ? invoices.find((invoice) => invoice.id === job.invoiceId)
        : undefined,
      inspection: job?.inspectionIds[0]
        ? inspections.find(
            (inspection) => inspection.id === job.inspectionIds[0],
          )
        : undefined,
    }),
    [unit, fleet, contact, job, invoices, inspections],
  );

  function selectThread(threadId: ID) {
    setSelectedId(threadId);
    markThreadRead(threadId);
  }

  return (
    /* Fills the shell's main pane exactly, so the two-pane view never pushes
       the page into a second, outer scrollbar. */
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Messages"
        subtitle={`${threads.length} ${pluralize(
          threads.length,
          'conversation',
        )} · ${unreadCount} unread`}
      />

      <div className="mb-4 flex items-start gap-2.5 rounded-lg bg-slate-100 px-3.5 py-2.5 text-xs text-slate-600 ring-1 ring-slate-200">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <p>
          Messaging is simulated in this prototype. Sending adds the message to
          the timeline here — it is not connected to a live SMS or email
          gateway, so no customer is contacted.
        </p>
      </div>

      <Card className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)_300px]">
        {/* Threads --------------------------------------------------- */}
        <div
          className={cn(
            'min-h-0 border-slate-200 lg:border-r',
            selected ? 'hidden lg:flex lg:flex-col' : 'flex flex-col',
          )}
        >
          <ThreadList
            threads={filtered}
            fleets={fleetIndex}
            contacts={contactIndex}
            selectedId={selectedId}
            query={query}
            onQueryChange={setQuery}
            onSelect={selectThread}
          />
        </div>

        {/* Conversation ---------------------------------------------- */}
        <div
          className={cn(
            'min-h-0 flex-col border-slate-200 xl:border-r',
            selected ? 'flex' : 'hidden lg:flex',
          )}
        >
          {!selected ? (
            <div className="flex flex-1 items-center justify-center">
              <EmptyState
                icon={<MessageSquare className="size-5" />}
                title="Pick a conversation"
                description="Choose a fleet on the left to read the thread and reply."
              />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="size-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {fleet?.name ?? 'Unknown fleet'}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {contact?.name ?? '—'}
                    {unit ? ` · Unit ${unit.unitNumber}` : ''}
                    {job ? ` · ${job.jobNumber}` : ''}
                  </p>
                </div>
              </div>

              <Conversation thread={selected} staff={staffIndex} />

              <Composer
                threadId={selected.id}
                templates={messageTemplates}
                context={templateContext}
              />
            </>
          )}
        </div>

        {/* Context --------------------------------------------------- */}
        <div className="hidden min-h-0 xl:block">
          {selected ? (
            <JobContextPanel
              fleet={fleet}
              contact={contact}
              job={job}
              unit={unit}
            />
          ) : (
            <div className="flex h-full items-center justify-center px-4 text-center text-sm text-slate-400">
              Job details appear here once you open a conversation.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
