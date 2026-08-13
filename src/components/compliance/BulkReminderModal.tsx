'use client';

import { AlertTriangle, CheckCircle2, Send } from 'lucide-react';
import { useState } from 'react';
import {
  ReminderPreview,
  bulkReminderMessage,
} from '@/components/compliance/ComplianceReminder';
import { EmptyState } from '@/components/shared/Chrome';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { INSPECTION_TYPE_SHORT } from '@/lib/constants';
import { duePhrase, pluralize } from '@/lib/format';
import { delay, useDemo } from '@/lib/store';
import type { ComplianceRecord, Contact, Fleet, ID, Unit } from '@/lib/types';

export interface BulkGroup {
  fleet: Fleet;
  contact?: Contact;
  threadId?: ID;
  items: { unit: Unit; record: ComplianceRecord }[];
}

interface SendResult {
  fleets: number;
  items: number;
  sms: number;
  email: number;
}

/**
 * One-click chase for everything that has already lapsed. Nothing leaves the
 * shop until the advisor has seen exactly what each fleet will receive.
 */
export function BulkReminderModal({
  groups,
  onClose,
}: {
  groups: BulkGroup[];
  onClose: () => void;
}) {
  const sendMessage = useDemo((s) => s.sendMessage);

  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<SendResult | null>(null);

  const totalItems = groups.reduce((sum, group) => sum + group.items.length, 0);

  async function handleSend() {
    setSending(true);
    await delay();

    let sms = 0;
    let email = 0;
    groups.forEach((group) => {
      const body = bulkReminderMessage(group.fleet.name, group.items);
      if (group.threadId) {
        sendMessage(group.threadId, body, 'sms');
        sms += 1;
      } else {
        email += 1;
      }
    });

    setResult({ fleets: groups.length, items: totalItems, sms, email });
    setSending(false);
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={result ? 'Reminders sent' : 'Send all overdue reminders'}
      subtitle={
        result
          ? undefined
          : `${totalItems} expired ${pluralize(totalItems, 'inspection')} across ${
              groups.length
            } ${pluralize(groups.length, 'fleet')}`
      }
      footer={
        result ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              icon={<Send className="size-4" />}
              loading={sending}
              disabled={groups.length === 0}
              onClick={handleSend}
            >
              Send {groups.length} {pluralize(groups.length, 'reminder')}
            </Button>
          </>
        )
      }
    >
      {groups.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="size-5" />}
          title="Nothing is overdue"
          description="Every tracked inspection across every fleet is still in date."
        />
      ) : result ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200 ring-inset">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold text-emerald-800">
                {result.fleets} {pluralize(result.fleets, 'fleet')} notified
                about {result.items} expired{' '}
                {pluralize(result.items, 'inspection')}
              </p>
              <p className="mt-0.5 text-sm text-slate-600">
                {result.sms} sent to an open SMS thread
                {result.email > 0
                  ? `, ${result.email} composed as email to the account contact.`
                  : '.'}
              </p>
            </div>
          </div>
          <ul className="divide-y divide-slate-100">
            {groups.map((group) => (
              <li
                key={group.fleet.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <span className="min-w-0 truncate text-sm text-slate-700">
                  {group.fleet.name}
                </span>
                <span className="shrink-0 text-xs font-medium text-emerald-700">
                  {group.threadId ? 'SMS delivered' : 'Email queued'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4 ring-1 ring-red-200 ring-inset">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-600" />
            <p className="text-sm text-slate-700">
              Each fleet gets one consolidated message listing every unit that
              has lapsed. Review the wording below — nothing is sent until you
              confirm.
            </p>
          </div>

          {groups.map((group) => (
            <div key={group.fleet.id}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  {group.fleet.name}
                </p>
                <p className="text-xs text-slate-500">
                  {group.items.length} expired{' '}
                  {pluralize(group.items.length, 'item')} ·{' '}
                  {group.threadId ? 'open SMS thread' : 'no thread — email'}
                </p>
              </div>

              <ul className="mb-2 flex flex-wrap gap-1.5">
                {group.items.slice(0, 8).map((item) => (
                  <li
                    key={item.record.id}
                    className="tabular rounded-md bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-red-200 ring-inset"
                  >
                    Unit {item.unit.unitNumber} ·{' '}
                    {INSPECTION_TYPE_SHORT[item.record.type]} ·{' '}
                    {duePhrase(item.record.expiresAt)}
                  </li>
                ))}
                {group.items.length > 8 ? (
                  <li className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    +{group.items.length - 8} more
                  </li>
                ) : null}
              </ul>

              <ReminderPreview
                body={bulkReminderMessage(group.fleet.name, group.items)}
                channel={group.threadId ? 'sms' : 'email'}
                recipient={
                  group.contact
                    ? group.threadId
                      ? `${group.contact.name} · ${group.contact.phone}`
                      : `${group.contact.name} · ${group.contact.email}`
                    : group.fleet.email
                }
              />
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
