'use client';

import { Mail, MessageSquare, Send } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState } from '@/components/shared/Chrome';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { dateTime } from '@/lib/format';
import { byId, delay, useDemo } from '@/lib/store';
import type { Job } from '@/lib/types';

export function MessagesTab({ job }: { job: Job }) {
  const threads = useDemo((s) => s.threads);
  const contacts = useDemo((s) => s.contacts);
  const sendMessage = useDemo((s) => s.sendMessage);

  const [draft, setDraft] = useState('');
  const [channel, setChannel] = useState<'sms' | 'email'>('sms');
  const [sending, setSending] = useState(false);

  const thread = threads.find((item) => item.jobId === job.id);
  const contact = byId(contacts, job.contactId);

  if (!thread) {
    return (
      <Card>
        <EmptyState
          icon={<MessageSquare className="size-5" />}
          title="No conversation on this job"
          description="Messages sent about this repair order will appear here."
          action={
            <Link
              href="/messages"
              className="inline-flex h-10 items-center rounded-lg bg-white px-4 text-sm font-medium text-slate-700 ring-1 shadow-sm ring-slate-300 hover:bg-slate-50"
            >
              Open all messages
            </Link>
          }
        />
      </Card>
    );
  }

  async function handleSend() {
    if (!draft.trim() || !thread) return;
    setSending(true);
    await delay();
    sendMessage(thread.id, draft.trim(), channel);
    setDraft('');
    setSending(false);
  }

  return (
    <Card>
      <CardHeader
        title={`Conversation with ${contact?.name ?? 'customer'}`}
        subtitle="SMS and email in one timeline"
        icon={<MessageSquare className="size-4" />}
        action={
          <Link
            href="/messages"
            className="text-sm font-medium text-ltek-700 hover:text-ltek-800"
          >
            All messages
          </Link>
        }
      />

      <CardBody className="space-y-3">
        {thread.messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              'flex',
              message.direction === 'outbound' ? 'justify-end' : 'justify-start',
            )}
          >
            <div
              className={cn(
                'max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:max-w-[70%]',
                message.direction === 'outbound'
                  ? 'bg-ltek-600 text-white'
                  : 'bg-slate-100 text-slate-800',
              )}
            >
              <p className="text-sm leading-relaxed">{message.body}</p>
              <div
                className={cn(
                  'mt-1 flex items-center gap-1.5 text-[11px]',
                  message.direction === 'outbound'
                    ? 'text-ltek-100'
                    : 'text-slate-400',
                )}
              >
                {message.channel === 'sms' ? (
                  <MessageSquare className="size-3" />
                ) : (
                  <Mail className="size-3" />
                )}
                {dateTime(message.sentAt)}
                {message.direction === 'outbound' ? ` · ${message.status}` : null}
              </div>
            </div>
          </div>
        ))}
      </CardBody>

      <div className="border-t border-slate-200 p-4">
        <div className="mb-2 flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 sm:w-fit">
          {(['sms', 'email'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setChannel(value)}
              className={cn(
                'flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:flex-none',
                channel === value
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700',
              )}
            >
              {value === 'sms' ? 'SMS' : 'Email'}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={2}
            placeholder={`Message ${contact?.name ?? 'the customer'}…`}
            className="flex-1 resize-none rounded-lg px-3 py-2 text-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
          />
          <Button
            variant="primary"
            loading={sending}
            disabled={!draft.trim()}
            icon={<Send className="size-4" />}
            onClick={handleSend}
          >
            Send
          </Button>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Prototype — messages are recorded in the demo, not delivered to a live
          SMS or email gateway.
        </p>
      </div>
    </Card>
  );
}
