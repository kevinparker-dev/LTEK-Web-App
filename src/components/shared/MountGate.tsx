'use client';

import { useSyncExternalStore, type ReactNode } from 'react';

/**
 * Holds rendering until the client has mounted.
 *
 * The demo dataset is generated from `Date.now()` at module load, so the
 * server and the client would otherwise produce different timestamps and React
 * would report a hydration mismatch. Gating here means every screen below this
 * point renders exactly once, on the client, with consistent data.
 */
export function MountGate({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  // Never-changing external store: the server snapshot is `false`, the client
  // snapshot `true`. React swaps the value on hydration without an effect.
  const mounted = useSyncExternalStore(
    subscribeNever,
    getClientSnapshot,
    getServerSnapshot,
  );

  if (!mounted) {
    return <>{fallback ?? <BootSkeleton />}</>;
  }

  return <>{children}</>;
}

/** The snapshot never changes after hydration, so there is nothing to watch. */
function subscribeNever() {
  return () => {};
}
function getClientSnapshot() {
  return true;
}
function getServerSnapshot() {
  return false;
}

function BootSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="size-8 animate-spin rounded-full border-2 border-slate-200 border-t-ltek-600" />
        <p className="text-sm text-slate-400">Loading LTEK…</p>
      </div>
    </div>
  );
}
