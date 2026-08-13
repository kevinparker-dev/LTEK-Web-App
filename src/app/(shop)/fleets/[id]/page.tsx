'use client';

import {
  ArrowLeft,
  Briefcase,
  Building2,
  ClipboardCheck,
  DollarSign,
  FileText,
  Mail,
  MapPin,
  Phone,
  Receipt,
  Truck,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import {
  AccountTypeBadge,
  ComplianceHealthBar,
} from '@/components/fleets/FleetBits';
import { UnitStatusBadge } from '@/components/units/UnitBits';
import {
  Avatar,
  DetailRow,
  EmptyState,
  PageHeader,
  SectionTitle,
  StatTile,
} from '@/components/shared/Chrome';
import {
  ComplianceBadge,
  InvoiceStatusBadge,
  JobStatusBadge,
} from '@/components/shared/Domain';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { TableWrap, Td, Th, Tr } from '@/components/ui/Table';
import { Tabs } from '@/components/ui/Tabs';
import {
  BILLING_TERMS_LABELS,
  CONTACT_ROLE_LABELS,
  INSPECTION_TYPE_LABELS,
  UNIT_TYPE_LABELS,
} from '@/lib/constants';
import {
  duePhrase,
  miles,
  money,
  moneyCompact,
  phone as formatPhone,
  relativeTime,
  shortDate,
  vinShort,
} from '@/lib/format';
import { complianceHealth, openJobs, revenueSince } from '@/lib/metrics';
import { byId, indexById, useDemo } from '@/lib/store';
import type { ID } from '@/lib/types';

type TabId =
  | 'overview'
  | 'units'
  | 'contacts'
  | 'jobs'
  | 'invoices'
  | 'compliance';

export default function FleetDetailPage() {
  return (
    <Suspense fallback={null}>
      <FleetDetail />
    </Suspense>
  );
}

function FleetDetail() {
  const params = useParams<{ id: string }>();
  const fleetId: ID = params.id;

  const fleets = useDemo((s) => s.fleets);
  const contacts = useDemo((s) => s.contacts);
  const units = useDemo((s) => s.units);
  const jobs = useDemo((s) => s.jobs);
  const invoices = useDemo((s) => s.invoices);
  const compliance = useDemo((s) => s.compliance);
  const staff = useDemo((s) => s.staff);

  const [tab, setTab] = useState<TabId>('overview');

  const fleet = useMemo(() => byId(fleets, fleetId), [fleets, fleetId]);
  const staffIndex = useMemo(() => indexById(staff), [staff]);

  const fleetUnits = useMemo(
    () =>
      units
        .filter((unit) => unit.fleetId === fleetId)
        .sort((a, b) =>
          a.unitNumber.localeCompare(b.unitNumber, undefined, {
            numeric: true,
          }),
        ),
    [units, fleetId],
  );

  const unitIndex = useMemo(() => indexById(fleetUnits), [fleetUnits]);

  const fleetContacts = useMemo(
    () => contacts.filter((contact) => contact.fleetId === fleetId),
    [contacts, fleetId],
  );

  const fleetJobs = useMemo(
    () =>
      jobs
        .filter((job) => job.fleetId === fleetId)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [jobs, fleetId],
  );

  const fleetInvoices = useMemo(
    () =>
      invoices
        .filter((invoice) => invoice.fleetId === fleetId)
        .sort(
          (a, b) =>
            new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime(),
        ),
    [invoices, fleetId],
  );

  const fleetCompliance = useMemo(() => {
    const unitIds = new Set(fleetUnits.map((unit) => unit.id));
    return compliance.filter((record) => unitIds.has(record.unitId));
  }, [compliance, fleetUnits]);

  const complianceByUnit = useMemo(() => {
    const map = new Map<ID, typeof fleetCompliance>();
    fleetCompliance.forEach((record) => {
      const list = map.get(record.unitId);
      if (list) list.push(record);
      else map.set(record.unitId, [record]);
    });
    map.forEach((list) =>
      list.sort(
        (a, b) =>
          new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime(),
      ),
    );
    return map;
  }, [fleetCompliance]);

  const openCount = useMemo(() => openJobs(fleetJobs).length, [fleetJobs]);

  const balance = useMemo(
    () =>
      Math.round(
        fleetInvoices
          .filter((inv) => inv.status !== 'paid' && inv.status !== 'void')
          .reduce((sum, inv) => sum + inv.balance, 0) * 100,
      ) / 100,
    [fleetInvoices],
  );

  const spend12Months = useMemo(
    () => revenueSince(fleetInvoices, 365),
    [fleetInvoices],
  );

  const health = useMemo(
    () => complianceHealth(fleetCompliance),
    [fleetCompliance],
  );

  const recentActivity = useMemo(
    () =>
      fleetJobs
        .flatMap((job) =>
          job.statusHistory.slice(-1).map((event) => ({ job, event })),
        )
        .sort(
          (a, b) =>
            new Date(b.event.at).getTime() - new Date(a.event.at).getTime(),
        )
        .slice(0, 8),
    [fleetJobs],
  );

  if (!fleet) {
    return (
      <div>
        <PageHeader title="Account not found" />
        <Card>
          <EmptyState
            icon={<Building2 className="size-5" />}
            title="This account no longer exists"
            description="It may have been removed since this link was created."
            action={
              <Link
                href="/fleets"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-ltek-600 px-4 text-sm font-medium text-white hover:bg-ltek-700"
              >
                <ArrowLeft className="size-4" />
                Back to fleets
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const advisor = staffIndex.get(fleet.assignedAdvisorId);
  const primaryContact = fleetContacts.find(
    (contact) => contact.id === fleet.primaryContactId,
  );

  return (
    <div>
      <Link
        href="/fleets"
        className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ltek-700"
      >
        <ArrowLeft className="size-4" />
        All fleets
      </Link>

      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {fleet.name}
            <AccountTypeBadge type={fleet.type} size="md" />
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-slate-400" />
              {fleet.address.line1}, {fleet.address.city}, {fleet.address.state}{' '}
              {fleet.address.zip}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="size-3.5 text-slate-400" />
              {formatPhone(fleet.phone)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="size-3.5 text-slate-400" />
              {fleet.email}
            </span>
            <span className="tabular">
              DOT {fleet.dotNumber ?? '—'} · {fleet.mcNumber ?? 'No MC#'}
            </span>
          </span>
        }
        actions={
          <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
            <Avatar initials={advisor?.initials ?? '—'} size="md" />
            <div className="leading-tight">
              <p className="text-xs text-slate-500">Service advisor</p>
              <p className="text-sm font-medium text-slate-900">
                {advisor?.name ?? 'Unassigned'}
              </p>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Units"
          value={fleetUnits.length}
          hint={`${fleetUnits.filter((u) => u.status === 'in_shop').length} in the shop now`}
          icon={<Truck className="size-4" />}
        />
        <StatTile
          label="Open jobs"
          value={openCount}
          hint={`${fleetJobs.length} jobs all time`}
          icon={<Wrench className="size-4" />}
        />
        <StatTile
          label="Spend · 12 months"
          value={moneyCompact(spend12Months)}
          hint={`${fleetInvoices.length} invoices on file`}
          icon={<DollarSign className="size-4" />}
        />
        <StatTile
          label="Outstanding balance"
          value={money(balance)}
          hint={`${fleetInvoices.filter((i) => i.status === 'overdue').length} invoices overdue`}
          icon={<Receipt className="size-4" />}
          tone={balance > 0 ? 'warning' : 'success'}
        />
      </div>

      <Tabs
        className="mt-6"
        active={tab}
        onChange={(id) => setTab(id as TabId)}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'units', label: 'Units', count: fleetUnits.length },
          { id: 'contacts', label: 'Contacts', count: fleetContacts.length },
          { id: 'jobs', label: 'Jobs', count: fleetJobs.length },
          { id: 'invoices', label: 'Invoices', count: fleetInvoices.length },
          {
            id: 'compliance',
            label: 'Compliance',
            count: fleetCompliance.length,
          },
        ]}
      />

      <div className="mt-5">
        {/* Overview -------------------------------------------------- */}
        {tab === 'overview' ? (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card>
              <CardHeader
                title="Billing"
                subtitle="How this account is invoiced"
                icon={<FileText className="size-4" />}
              />
              <CardBody>
                <dl className="divide-y divide-slate-100">
                  <DetailRow
                    label="Terms"
                    value={BILLING_TERMS_LABELS[fleet.billing.terms]}
                  />
                  <DetailRow
                    label="Consolidated monthly billing"
                    value={fleet.billing.consolidatedMonthly ? 'Yes' : 'No'}
                  />
                  <DetailRow
                    label="Requires PO number"
                    value={fleet.billing.requiresPO ? 'Yes' : 'No'}
                  />
                  <DetailRow
                    label="Auto-approve limit"
                    value={
                      fleet.billing.autoApproveLimit
                        ? money(fleet.billing.autoApproveLimit)
                        : 'None — every job needs approval'
                    }
                  />
                  {fleet.laborRateOverride ? (
                    <DetailRow
                      label="Negotiated labor rate"
                      value={`${money(fleet.laborRateOverride)}/hr`}
                    />
                  ) : null}
                  <DetailRow
                    label="Customer since"
                    value={shortDate(fleet.createdAt)}
                  />
                </dl>

                <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600">
                  {fleet.billing.autoApproveLimit ? (
                    <>
                      <span className="font-medium text-slate-700">
                        Auto-approve limit:
                      </span>{' '}
                      work quoted under{' '}
                      {money(fleet.billing.autoApproveLimit)} starts immediately
                      without waiting for a signature — anything above it is held
                      in Awaiting Approval until a contact with authority signs
                      off.
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-slate-700">
                        No auto-approve limit:
                      </span>{' '}
                      every estimate on this account is held in Awaiting Approval
                      until a contact with authority signs off, no matter how
                      small the amount.
                    </>
                  )}
                </p>

                {fleet.billing.consolidatedMonthly ? (
                  <p className="mt-2 rounded-lg bg-ltek-50 px-3 py-2.5 text-xs leading-relaxed text-ltek-800">
                    Invoices roll into one monthly statement rather than being
                    billed per repair order.
                  </p>
                ) : null}
              </CardBody>
            </Card>

            <Card className="xl:col-span-2">
              <CardHeader
                title="Recent activity"
                subtitle="Latest status change on each job for this account"
                icon={<Wrench className="size-4" />}
              />
              {recentActivity.length === 0 ? (
                <EmptyState
                  icon={<Wrench className="size-5" />}
                  title="No job activity yet"
                  description="Work written for this account will appear here."
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recentActivity.map(({ job, event }) => {
                    const unit = unitIndex.get(job.unitId);
                    return (
                      <li key={`${job.id}-${event.at}`}>
                        <Link
                          href={`/jobs/${job.id}`}
                          className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                        >
                          <JobStatusBadge status={event.status} size="sm" />
                          <span className="min-w-0 flex-1 truncate text-sm text-slate-700">
                            Unit {unit?.unitNumber ?? '—'} · {job.jobNumber}
                            <span className="ml-2 text-slate-400">
                              {job.complaint}
                            </span>
                          </span>
                          <span className="shrink-0 text-xs text-slate-400">
                            {relativeTime(event.at)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}

              <CardBody className="border-t border-slate-100">
                <SectionTitle>Compliance health</SectionTitle>
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm text-slate-600">
                    {fleetCompliance.length} inspection records tracked across{' '}
                    {fleetUnits.length} units
                  </p>
                  <ComplianceHealthBar
                    value={health}
                    records={fleetCompliance.length}
                  />
                </div>
                {primaryContact ? (
                  <p className="mt-3 text-xs text-slate-500">
                    Primary contact:{' '}
                    <span className="font-medium text-slate-700">
                      {primaryContact.name}
                    </span>{' '}
                    · {CONTACT_ROLE_LABELS[primaryContact.role]} ·{' '}
                    {formatPhone(primaryContact.phone)}
                  </p>
                ) : null}
              </CardBody>
            </Card>
          </div>
        ) : null}

        {/* Units ------------------------------------------------------ */}
        {tab === 'units' ? (
          <Card>
            {fleetUnits.length === 0 ? (
              <EmptyState
                icon={<Truck className="size-5" />}
                title="No units on this account"
                description="Equipment added for this customer will show up here."
              />
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Unit</Th>
                    <Th>Type</Th>
                    <Th>Year / Make / Model</Th>
                    <Th>Engine</Th>
                    <Th align="right">Odometer</Th>
                    <Th>VIN</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {fleetUnits.map((unit) => (
                    <Tr key={unit.id}>
                      <Td>
                        <Link
                          href={`/units/${unit.id}`}
                          className="font-semibold text-slate-900 hover:text-ltek-700"
                        >
                          Unit {unit.unitNumber}
                        </Link>
                        <p className="text-xs text-slate-500">
                          Plate {unit.licensePlate} · {unit.state}
                        </p>
                      </Td>
                      <Td className="text-slate-600">
                        {UNIT_TYPE_LABELS[unit.type]}
                      </Td>
                      <Td className="text-slate-600">
                        {unit.year} {unit.make} {unit.model}
                      </Td>
                      <Td className="text-slate-600">
                        {unit.engine
                          ? `${unit.engine.make} ${unit.engine.model}`
                          : '—'}
                      </Td>
                      <Td align="right" className="tabular">
                        {unit.type === 'trailer' || unit.odometer === 0
                          ? '—'
                          : miles(unit.odometer)}
                      </Td>
                      <Td className="font-mono text-xs text-slate-500">
                        {vinShort(unit.vin)}
                      </Td>
                      <Td>
                        <UnitStatusBadge status={unit.status} />
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Card>
        ) : null}

        {/* Contacts --------------------------------------------------- */}
        {tab === 'contacts' ? (
          fleetContacts.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Briefcase className="size-5" />}
                title="No contacts on file"
                description="Add a contact so estimates have somewhere to go."
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {fleetContacts.map((contact) => (
                <Card key={contact.id}>
                  <CardBody>
                    <div className="flex items-start gap-3">
                      <Avatar
                        initials={contact.name
                          .split(' ')
                          .slice(0, 2)
                          .map((part) => part[0]?.toUpperCase() ?? '')
                          .join('')}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-slate-900">
                            {contact.name}
                          </p>
                          {contact.id === fleet.primaryContactId ? (
                            <Badge
                              tone="bg-ltek-50 text-ltek-700 ring-ltek-200"
                              size="sm"
                            >
                              Primary
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-sm text-slate-500">
                          {CONTACT_ROLE_LABELS[contact.role]}
                        </p>
                      </div>
                    </div>

                    <dl className="mt-3 divide-y divide-slate-100">
                      <DetailRow
                        label="Email"
                        value={
                          <span className="truncate">{contact.email}</span>
                        }
                      />
                      <DetailRow
                        label="Phone"
                        value={
                          <span className="tabular">
                            {formatPhone(contact.phone)}
                          </span>
                        }
                      />
                      <DetailRow
                        label="Prefers"
                        value={
                          contact.preferredChannel === 'sms'
                            ? 'Text message'
                            : contact.preferredChannel === 'email'
                              ? 'Email'
                              : 'Phone call'
                        }
                      />
                    </dl>

                    <p
                      className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
                        contact.canApprove
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-slate-50 text-slate-500'
                      }`}
                    >
                      {contact.canApprove
                        ? contact.approvalLimit
                          ? `Can approve up to ${money(contact.approvalLimit)}`
                          : 'Can approve work — no dollar limit'
                        : 'Cannot approve work'}
                    </p>
                  </CardBody>
                </Card>
              ))}
            </div>
          )
        ) : null}

        {/* Jobs ------------------------------------------------------- */}
        {tab === 'jobs' ? (
          <Card>
            {fleetJobs.length === 0 ? (
              <EmptyState
                icon={<Wrench className="size-5" />}
                title="No jobs for this account"
                description="Repair orders written for this customer will appear here."
              />
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>RO</Th>
                    <Th>Unit</Th>
                    <Th>Complaint</Th>
                    <Th>Status</Th>
                    <Th>Opened</Th>
                  </tr>
                </thead>
                <tbody>
                  {fleetJobs.map((job) => {
                    const unit = unitIndex.get(job.unitId);
                    return (
                      <Tr key={job.id}>
                        <Td>
                          <Link
                            href={`/jobs/${job.id}`}
                            className="tabular font-semibold text-slate-900 hover:text-ltek-700"
                          >
                            {job.jobNumber}
                          </Link>
                        </Td>
                        <Td>
                          {unit ? (
                            <Link
                              href={`/units/${unit.id}`}
                              className="text-slate-700 hover:text-ltek-700"
                            >
                              Unit {unit.unitNumber}
                            </Link>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </Td>
                        <Td>
                          <p className="line-clamp-2 max-w-md text-slate-600">
                            {job.complaint}
                          </p>
                        </Td>
                        <Td>
                          <JobStatusBadge status={job.status} size="sm" />
                        </Td>
                        <Td className="text-slate-500">
                          {shortDate(job.createdAt)}
                        </Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </TableWrap>
            )}
          </Card>
        ) : null}

        {/* Invoices --------------------------------------------------- */}
        {tab === 'invoices' ? (
          <Card>
            {fleetInvoices.length === 0 ? (
              <EmptyState
                icon={<Receipt className="size-5" />}
                title="No invoices yet"
                description="Completed work billed to this account will appear here."
              />
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Invoice</Th>
                    <Th>Issued</Th>
                    <Th>Due</Th>
                    <Th>Status</Th>
                    <Th align="right">Total</Th>
                    <Th align="right">Balance</Th>
                  </tr>
                </thead>
                <tbody>
                  {fleetInvoices.map((invoice) => (
                    <Tr key={invoice.id}>
                      <Td>
                        <Link
                          href={`/invoices/${invoice.id}`}
                          className="tabular font-semibold text-slate-900 hover:text-ltek-700"
                        >
                          {invoice.invoiceNumber}
                        </Link>
                        {invoice.poNumber ? (
                          <p className="text-xs text-slate-500">
                            PO {invoice.poNumber}
                          </p>
                        ) : null}
                      </Td>
                      <Td className="text-slate-500">
                        {shortDate(invoice.issuedAt)}
                      </Td>
                      <Td className="text-slate-500">
                        {shortDate(invoice.dueAt)}
                      </Td>
                      <Td>
                        <InvoiceStatusBadge status={invoice.status} />
                      </Td>
                      <Td align="right" className="tabular">
                        {money(invoice.total)}
                      </Td>
                      <Td
                        align="right"
                        className={`tabular font-medium ${
                          invoice.balance > 0 ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        {invoice.balance > 0 ? money(invoice.balance) : '—'}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Card>
        ) : null}

        {/* Compliance ------------------------------------------------- */}
        {tab === 'compliance' ? (
          fleetCompliance.length === 0 ? (
            <Card>
              <EmptyState
                icon={<ClipboardCheck className="size-5" />}
                title="No compliance records"
                description="DOT, BIT, 90-day and CARB records will be tracked here once inspections are performed."
              />
            </Card>
          ) : (
            <div className="space-y-4">
              {fleetUnits
                .filter((unit) => (complianceByUnit.get(unit.id) ?? []).length > 0)
                .map((unit) => {
                  const records = complianceByUnit.get(unit.id) ?? [];
                  return (
                    <Card key={unit.id}>
                      <CardHeader
                        title={
                          <Link
                            href={`/units/${unit.id}`}
                            className="hover:text-ltek-700"
                          >
                            Unit {unit.unitNumber}
                          </Link>
                        }
                        subtitle={`${unit.year} ${unit.make} ${unit.model} · ${UNIT_TYPE_LABELS[unit.type]}`}
                        icon={<ClipboardCheck className="size-4" />}
                        action={
                          <ComplianceHealthBar
                            value={complianceHealth(records)}
                            records={records.length}
                          />
                        }
                      />
                      <TableWrap>
                        <thead>
                          <tr>
                            <Th>Inspection</Th>
                            <Th>Last performed</Th>
                            <Th>Expires</Th>
                            <Th>Status</Th>
                            <Th>Certificate</Th>
                            <Th>Performed by</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {records.map((record) => (
                            <Tr key={record.id}>
                              <Td className="font-medium text-slate-800">
                                {INSPECTION_TYPE_LABELS[record.type]}
                              </Td>
                              <Td className="text-slate-500">
                                {record.performedAt
                                  ? shortDate(record.performedAt)
                                  : '—'}
                              </Td>
                              <Td className="text-slate-600">
                                {shortDate(record.expiresAt)}
                                <span className="ml-2 text-xs text-slate-400">
                                  {duePhrase(record.expiresAt)}
                                </span>
                              </Td>
                              <Td>
                                <ComplianceBadge
                                  expiresAt={record.expiresAt}
                                  size="sm"
                                />
                              </Td>
                              <Td className="font-mono text-xs text-slate-500">
                                {record.certificateNumber ?? '—'}
                              </Td>
                              <Td className="text-slate-600">
                                {record.performedBy === 'ltek'
                                  ? 'LTEK Diagnostics'
                                  : 'External shop'}
                              </Td>
                            </Tr>
                          ))}
                        </tbody>
                      </TableWrap>
                    </Card>
                  );
                })}
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}
