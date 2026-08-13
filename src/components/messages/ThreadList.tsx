'use client';

import { Mail, MessageSquare, Search } from 'lucide-react';
import { EmptyState } from '@/components/shared/Chrome';
import { cn } from '@/lib/cn';
import { relativeTime } from '@/lib/format';
import type { Contact, Fleet, ID, MessageThread } from '@/lib/types';

/** Left pane: every conversation, newest first. */
export function ThreadList({
  threads,
  fleets,
  contacts,
  selectedId,
  query,
  onQueryChange,
  onSelect,
}: {
  threads: MessageThread[];
  fleets: Map<ID, Fleet>;
  contacts: Map<ID, Contact>;
  selectedId: ID | null;
  query: string;
  onQueryChange: (value: string) => void;
  onSelect: (threadId: ID) => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-slate-200 p-3">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Fleet, contact, message…"
            aria-label="Search conversations"
            className="w-full rounded-lg bg-white py-2 pr-3 pl-9 text-sm ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-ltek-500"
          />
        </div>
      </div>

      {threads.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="size-5" />}
          title="No conversations match"
          description="Try a different fleet name, contact or phrase."
        />
      ) : (
        <ul className="scroll-thin min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
          {threads.map((thread) => {
            const fleet = fleets.get(thread.fleetId);
            const contact = contacts.get(thread.contactId);
            const last = thread.messages[thread.messages.length - 1];
            const active = thread.id === selectedId;

            return (
              <li key={thread.id}>
                <button
                  type="button"
                  onClick={() => onSelect(thread.id)}
                  className={cn(
                    'w-full px-4 py-3 text-left transition-colors',
                    active ? 'bg-ltek-50' : 'hover:bg-slate-50',
                  )}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={cn(
                        'mt-1.5 size-2 shrink-0 rounded-full',
                        thread.unreadCount > 0 ? 'bg-ltek-500' : 'bg-transparent',
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p
                          className={cn(
                            'truncate text-sm',
                            thread.unreadCount > 0
                              ? 'font-semibold text-slate-900'
                              : 'font-medium text-slate-800',
                          )}
                        >
                          {fleet?.name ?? 'Unknown fleet'}
                        </p>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {relativeTime(thread.lastMessageAt)}
                        </span>
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {contact?.name ?? '—'}
                      </p>
                      <p className="mt-1 line-clamp-2 flex items-start gap-1.5 text-xs text-slate-500">
                        {last?.channel === 'email' ? (
                          <Mail className="mt-0.5 size-3 shrink-0" aria-hidden />
                        ) : (
                          <MessageSquare
                            className="mt-0.5 size-3 shrink-0"
                            aria-hidden
                          />
                        )}
                        <span className="min-w-0">
                          {last?.direction === 'outbound' ? 'You: ' : ''}
                          {last?.body ?? 'No messages yet'}
                        </span>
                      </p>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
