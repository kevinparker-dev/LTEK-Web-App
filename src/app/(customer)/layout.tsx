'use client';

import { Phone } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { MountGate } from '@/components/shared/MountGate';
import { PersonaSwitcher } from '@/components/shell/PersonaSwitcher';
import { phone } from '@/lib/format';

const LTEK_PHONE = '6198480459';
const TAGLINE = "We Don't Guess. We Diagnose.";

/**
 * Shell for everything a customer sees — the fleet portal, online booking and
 * the estimate approval page. Deliberately plain and brand-led: a fleet manager
 * lands here from a text message on a phone, often standing in a yard.
 */
export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <MountGate>
      <div className="flex min-h-screen flex-col bg-slate-50 text-base">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
            <Link
              href="/portal"
              className="flex shrink-0 items-center"
              aria-label="LTEK Diagnostics fleet portal"
            >
              <Image
                src="/ltek-logo.svg"
                alt="LTEK Diagnostics"
                width={150}
                height={40}
                priority
              />
            </Link>

            <p className="hidden min-w-0 flex-1 truncate pl-2 text-sm text-slate-500 md:block">
              {TAGLINE}
            </p>

            <div className="ml-auto flex items-center gap-2">
              <a
                href={`tel:${LTEK_PHONE}`}
                className="inline-flex h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-ltek-700 transition-colors hover:bg-ltek-50"
              >
                <Phone className="size-4" aria-hidden />
                <span className="tabular hidden sm:inline">
                  {phone(LTEK_PHONE)}
                </span>
                <span className="sr-only sm:hidden">Call LTEK Diagnostics</span>
              </a>
              <PersonaSwitcher />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>
              <span className="font-semibold text-slate-700">
                LTEK Diagnostics
              </span>{' '}
              · Otay Mesa, San Diego · {TAGLINE}
            </p>
            <a
              href={`tel:${LTEK_PHONE}`}
              className="tabular font-medium text-ltek-700 hover:text-ltek-800"
            >
              {phone(LTEK_PHONE)}
            </a>
          </div>
        </footer>
      </div>
    </MountGate>
  );
}
