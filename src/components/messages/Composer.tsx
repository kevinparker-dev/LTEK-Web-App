'use client';

import { FileText, Mail, MessageSquare, Send } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { delay, useDemo } from '@/lib/store';
import type { ID, Message, MessageTemplate } from '@/lib/types';
import { fillTemplate, type TemplateContext } from './placeholders';

const SMS_SOFT_LIMIT = 320;

/** Message box with the channel toggle and the template picker. */
export function Composer({
  threadId,
  templates,
  context,
}: {
  threadId: ID;
  templates: MessageTemplate[];
  context: TemplateContext;
}) {
  const sendMessage = useDemo((s) => s.sendMessage);

  const [body, setBody] = useState('');
  const [channel, setChannel] = useState<Message['channel']>('sms');
  const [sending, setSending] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const trimmed = body.trim();
  const overLimit = channel === 'sms' && trimmed.length > SMS_SOFT_LIMIT;

  async function handleSend() {
    if (trimmed === '' || sending) return;
    setSending(true);
    await delay();
    sendMessage(threadId, trimmed, channel);
    setBody('');
    setSending(false);
  }

  function applyTemplate(template: MessageTemplate) {
    setBody(fillTemplate(template.body, context));
    setChannel(template.channel);
    setPickerOpen(false);
  }

  return (
    <div className="relative border-t border-slate-200 bg-white p-3">
      {pickerOpen ? (
        <>
          <button
            type="button"
            aria-label="Close template picker"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setPickerOpen(false)}
          />
          <div className="absolute bottom-full left-3 z-20 mb-2 w-[min(28rem,calc(100%-1.5rem))] overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-slate-200">
            <p className="border-b border-slate-200 px-4 py-2.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Templates · placeholders fill from this job
            </p>
            <ul className="scroll-thin max-h-72 divide-y divide-slate-100 overflow-y-auto">
              {templates.map((template) => (
                <li key={template.id}>
                  <button
                    type="button"
                    onClick={() => applyTemplate(template)}
                    className="w-full px-4 py-2.5 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2">
                      {template.channel === 'email' ? (
                        <Mail className="size-3.5 text-slate-400" aria-hidden />
                      ) : (
                        <MessageSquare
                          className="size-3.5 text-slate-400"
                          aria-hidden
                        />
                      )}
                      <span className="text-sm font-medium text-slate-900">
                        {template.name}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                      {fillTemplate(template.body, context)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}

      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5">
          {(['sms', 'email'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setChannel(option)}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                channel === option
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700',
              )}
            >
              {option === 'email' ? (
                <Mail className="size-3.5" />
              ) : (
                <MessageSquare className="size-3.5" />
              )}
              {option === 'email' ? 'Email' : 'SMS'}
            </button>
          ))}
        </div>

        <Button
          size="sm"
          variant="secondary"
          icon={<FileText className="size-4" />}
          onClick={() => setPickerOpen((open) => !open)}
        >
          Templates
        </Button>

        {trimmed.length > 0 ? (
          <span
            className={cn(
              'tabular ml-auto text-xs',
              overLimit ? 'text-amber-700' : 'text-slate-400',
            )}
          >
            {trimmed.length} characters
            {overLimit ? ' · sends as multiple SMS' : ''}
          </span>
        ) : null}
      </div>

      <div className="flex items-end gap-2">
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={3}
          aria-label="Message body"
          placeholder={
            channel === 'sms'
              ? 'Text the customer an update…'
              : 'Write an email to the customer…'
          }
          className="w-full resize-y rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
        />
        <Button
          variant="primary"
          loading={sending}
          disabled={trimmed === ''}
          icon={<Send className="size-4" />}
          onClick={handleSend}
        >
          Send
        </Button>
      </div>
    </div>
  );
}
