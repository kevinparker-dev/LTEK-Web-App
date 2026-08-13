'use client';

import { format, isSameDay, parseISO } from 'date-fns';
import { Check, CheckCheck, Mail, MessageSquare } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import type { ID, Message, MessageThread, StaffMember } from '@/lib/types';

const STATUS_LABEL: Record<Message['status'], string> = {
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
};

/** SMS and email in one timeline — the way the customer actually experiences it. */
export function Conversation({
  thread,
  staff,
}: {
  thread: MessageThread;
  staff: Map<ID, StaffMember>;
}) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [thread.id, thread.messages.length]);

  return (
    <div className="scroll-thin min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4">
      {thread.messages.map((message, index) => {
        const previous = thread.messages[index - 1];
        const sentAt = parseISO(message.sentAt);
        const newDay =
          !previous || !isSameDay(parseISO(previous.sentAt), sentAt);
        const outbound = message.direction === 'outbound';
        const author = message.staffId ? staff.get(message.staffId) : undefined;

        return (
          <div key={message.id}>
            {newDay ? (
              <div className="my-3 flex items-center gap-3">
                <span className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
                  {format(sentAt, 'EEEE, MMM d')}
                </span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>
            ) : null}

            <div className={cn('flex', outbound ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[85%] sm:max-w-[70%]')}>
                <div
                  className={cn(
                    'rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ring-1',
                    outbound
                      ? 'rounded-br-sm bg-ltek-600 text-white ring-ltek-700'
                      : 'rounded-bl-sm bg-white text-slate-800 ring-slate-200',
                  )}
                >
                  {message.body}
                </div>

                <div
                  className={cn(
                    'mt-1 flex items-center gap-1.5 text-[11px] text-slate-400',
                    outbound ? 'justify-end' : 'justify-start',
                  )}
                >
                  {message.channel === 'email' ? (
                    <Mail className="size-3" aria-hidden />
                  ) : (
                    <MessageSquare className="size-3" aria-hidden />
                  )}
                  <span className="uppercase">{message.channel}</span>
                  <span aria-hidden>·</span>
                  <span className="tabular">{format(sentAt, 'h:mm a')}</span>
                  {outbound ? (
                    <>
                      <span aria-hidden>·</span>
                      <span className="inline-flex items-center gap-1">
                        {message.status === 'sent' ? (
                          <Check className="size-3" aria-hidden />
                        ) : (
                          <CheckCheck
                            className={cn(
                              'size-3',
                              message.status === 'read' && 'text-ltek-600',
                            )}
                            aria-hidden
                          />
                        )}
                        {STATUS_LABEL[message.status]}
                      </span>
                      {author ? (
                        <>
                          <span aria-hidden>·</span>
                          <span>{author.name}</span>
                        </>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
