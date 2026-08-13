'use client';

/**
 * Template placeholder substitution.
 *
 * A template is only useful if it comes out ready to send, so every token we
 * can resolve from the thread's fleet, unit, job or invoice is filled in, and
 * anything we cannot resolve is stripped rather than left as `{{...}}` for an
 * advisor to notice too late.
 */

import { INSPECTION_TYPE_LABELS, BILLING_TERMS_LABELS } from '@/lib/constants';
import { downtimeMinutes, longDuration, shortDate } from '@/lib/format';
import type {
  Contact,
  Fleet,
  Inspection,
  Invoice,
  Job,
  Unit,
} from '@/lib/types';

export interface TemplateContext {
  unit?: Unit;
  fleet?: Fleet;
  contact?: Contact;
  job?: Job;
  invoice?: Invoice;
  inspection?: Inspection;
}

function approvalLink(job?: Job): string | null {
  if (!job) return null;
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return `${origin}/approve/${job.id}`;
}

function resolve(token: string, context: TemplateContext): string | null {
  switch (token) {
    case 'unit':
      return context.unit?.unitNumber ?? null;
    case 'name':
      return context.contact?.name.split(' ')[0] ?? null;
    case 'link':
      return approvalLink(context.job);
    case 'date': {
      const job = context.job;
      if (job?.promisedAt) return shortDate(job.promisedAt);
      return null;
    }
    case 'invoice':
      return context.invoice?.invoiceNumber ?? null;
    case 'terms':
      return context.invoice
        ? BILLING_TERMS_LABELS[context.invoice.terms]
        : context.fleet
          ? BILLING_TERMS_LABELS[context.fleet.billing.terms]
          : null;
    case 'downtime': {
      const job = context.job;
      const minutes = downtimeMinutes(job?.checkedInAt, job?.readyAt);
      return minutes === null ? null : longDuration(minutes);
    }
    case 'inspection':
      return context.inspection
        ? INSPECTION_TYPE_LABELS[context.inspection.type]
        : null;
    default:
      return null;
  }
}

/** Fills what it can, strips what it cannot, and tidies the leftovers. */
export function fillTemplate(body: string, context: TemplateContext): string {
  return body
    .replace(/\{\{\s*(\w+)\s*\}\}/g, (_match, token: string) => {
      return resolve(token, context) ?? '';
    })
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/\s+$/gm, '')
    .trim();
}

/** Tokens a template uses, for the "will be filled in" preview. */
export function templateTokens(body: string): string[] {
  return [...body.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((match) => match[1]);
}
