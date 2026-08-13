'use client';

import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Snowflake,
  Stethoscope,
  Truck,
  Wind,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  DEFAULT_HOURS,
  formatClock,
  halfHourSlots,
  isBusinessDay,
  parseBusinessHours,
} from '@/components/schedule/scheduleUtils';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Select, TextArea, TextInput } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { phone as formatPhone, weekdayDate } from '@/lib/format';
import { delay, useDemo } from '@/lib/store';
import type { ServiceType } from '@/lib/types';

interface ServiceOption {
  id: string;
  label: string;
  description: string;
  icon: typeof Stethoscope;
  types: ServiceType[];
  duration: number;
  mobileOnly?: boolean;
}

const SERVICES: ServiceOption[] = [
  {
    id: 'diagnostics',
    label: 'Diagnostics',
    description: 'Check engine light, derate, fault codes — full ECM scan',
    icon: Stethoscope,
    types: ['diagnostics'],
    duration: 60,
  },
  {
    id: 'aftertreatment',
    label: 'Aftertreatment / DEF',
    description: 'DPF, SCR, DEF system, failed regens',
    icon: Wind,
    types: ['diagnostics', 'aftertreatment', 'def_system'],
    duration: 180,
  },
  {
    id: 'pm',
    label: 'PM Service',
    description: 'Oil, filters, fluids and a full multipoint inspection',
    icon: Wrench,
    types: ['pm_service'],
    duration: 120,
  },
  {
    id: 'inspection',
    label: 'DOT / BIT Inspection',
    description: 'Annual DOT, BIT or 90-day inspection and certificate',
    icon: CheckCircle2,
    types: ['inspection'],
    duration: 120,
  },
  {
    id: 'carb',
    label: 'CARB Clean Truck Check',
    description: 'OBD emissions test and compliance reporting',
    icon: CheckCircle2,
    types: ['inspection'],
    duration: 60,
  },
  {
    id: 'brakes',
    label: 'Brakes & Air System',
    description: 'Air leaks, slow build, linings, chambers, slack adjusters',
    icon: Truck,
    types: ['brakes'],
    duration: 180,
  },
  {
    id: 'hvac',
    label: 'A/C & HVAC',
    description: 'Blowing warm, compressor, condenser, cab heat',
    icon: Snowflake,
    types: ['hvac'],
    duration: 120,
  },
  {
    id: 'mobile',
    label: 'Mobile / Roadside',
    description: 'Truck down and cannot be driven in — we come to you',
    icon: MapPin,
    types: ['mobile_repair', 'diagnostics'],
    duration: 120,
    mobileOnly: true,
  },
];

const STEPS = ['Service', 'Truck', 'Where', 'When', 'Confirm'];

/** Customer-facing booking reference. Kept out of the component so reading the
 *  clock stays outside the render path. */
function bookingReference(): string {
  return `BK-${String(Date.now()).slice(-6)}`;
}

export default function BookingPage() {
  const fleets = useDemo((s) => s.fleets);
  const units = useDemo((s) => s.units);
  const contacts = useDemo((s) => s.contacts);
  const appointments = useDemo((s) => s.appointments);
  const settings = useDemo((s) => s.settings);
  const addAppointment = useDemo((s) => s.addAppointment);

  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [fleetId, setFleetId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [complaint, setComplaint] = useState('');
  const [location, setLocation] = useState<'in_shop' | 'mobile'>('in_shop');
  const [address, setAddress] = useState('');
  const [dayOffset, setDayOffset] = useState<number | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [contactId, setContactId] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState<string | null>(null);

  const service = SERVICES.find((item) => item.id === serviceId);
  const hours = useMemo(
    () => parseBusinessHours(settings.hours) ?? DEFAULT_HOURS,
    [settings.hours],
  );

  const fleetUnits = useMemo(
    () => units.filter((unit) => unit.fleetId === fleetId),
    [units, fleetId],
  );
  const fleetContacts = useMemo(
    () => contacts.filter((contact) => contact.fleetId === fleetId),
    [contacts, fleetId],
  );

  /** Next ten business days. */
  const days = useMemo(() => {
    const out: { offset: number; date: Date }[] = [];
    let offset = 0;
    while (out.length < 10 && offset < 21) {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      date.setHours(0, 0, 0, 0);
      if (isBusinessDay(date)) out.push({ offset, date });
      offset += 1;
    }
    return out;
  }, []);

  const slots = useMemo(() => halfHourSlots(hours), [hours]);

  const takenSlots = useMemo(() => {
    if (dayOffset === null) return new Set<string>();
    const target = days.find((d) => d.offset === dayOffset);
    if (!target) return new Set<string>();
    const key = target.date.toISOString().slice(0, 10);
    return new Set(
      appointments
        .filter((appointment) => appointment.scheduledStart.slice(0, 10) === key)
        .map((appointment) => {
          const date = new Date(appointment.scheduledStart);
          return `${String(date.getHours()).padStart(2, '0')}:${String(
            date.getMinutes(),
          ).padStart(2, '0')}`;
        }),
    );
  }, [appointments, dayOffset, days]);

  const selectedUnit = fleetUnits.find((unit) => unit.id === unitId);
  const selectedFleet = fleets.find((fleet) => fleet.id === fleetId);
  const selectedContact = fleetContacts.find((c) => c.id === contactId);
  const selectedDay = days.find((d) => d.offset === dayOffset);

  const canAdvance = [
    Boolean(serviceId),
    Boolean(fleetId && unitId && complaint.trim().length > 3),
    location === 'in_shop' || address.trim().length > 3,
    dayOffset !== null && Boolean(slot),
    Boolean(contactId),
  ][step];

  function chooseFleet(id: string) {
    setFleetId(id);
    setUnitId('');
    const primary = contacts.find(
      (contact) => contact.fleetId === id && contact.canApprove,
    );
    const fallback = contacts.find((contact) => contact.fleetId === id);
    const chosen = primary ?? fallback;
    setContactId(chosen?.id ?? '');
    setContactPhone(chosen ? formatPhone(chosen.phone) : '');
  }

  async function handleSubmit() {
    if (!service || !selectedDay || !slot || !selectedUnit) return;
    setSubmitting(true);
    await delay(900);

    const [hour, minute] = slot.split(':').map(Number);
    const start = new Date(selectedDay.date);
    start.setHours(hour ?? 8, minute ?? 0, 0, 0);

    addAppointment({
      fleetId,
      unitId,
      contactId,
      serviceTypes: service.types,
      location,
      scheduledStart: start.toISOString(),
      estimatedDuration: service.duration,
      bayId: location === 'mobile' ? 'bay-mobile' : undefined,
      status: 'requested',
      source: 'online',
      notes: complaint.trim(),
    });

    setReference(bookingReference());
    setSubmitting(false);
  }

  /* ---------------- Confirmation ---------------- */

  if (reference) {
    return (
      <Card>
        <CardBody className="py-10 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-emerald-50">
            <CheckCircle2 className="size-7 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Booking requested
          </h1>
          <p className="mx-auto mt-2 max-w-md text-slate-600">
            We have your request for Unit {selectedUnit?.unitNumber}. A service
            advisor will confirm the slot by text shortly.
          </p>

          <p className="tabular mt-4 font-mono text-lg font-semibold text-slate-900">
            {reference}
          </p>
          <p className="text-sm text-slate-500">your reference</p>

          <div className="mx-auto mt-6 max-w-sm rounded-xl bg-slate-50 p-4 text-left ring-1 ring-slate-200">
            <Summary label="Service" value={service?.label ?? '—'} />
            <Summary
              label="Unit"
              value={
                selectedUnit
                  ? `${selectedUnit.unitNumber} · ${selectedUnit.year} ${selectedUnit.make} ${selectedUnit.model}`
                  : '—'
              }
            />
            <Summary
              label="When"
              value={
                selectedDay && slot
                  ? `${weekdayDate(selectedDay.date.toISOString())} at ${formatClock(slot)}`
                  : '—'
              }
            />
            <Summary
              label="Where"
              value={location === 'mobile' ? address : 'LTEK Diagnostics, Otay Mesa'}
            />
          </div>

          <div className="mx-auto mt-6 max-w-md rounded-xl bg-ltek-50 p-4 text-left">
            <p className="flex items-center gap-2 font-medium text-ltek-900">
              <Clock className="size-4" />
              What happens next
            </p>
            <p className="mt-1.5 text-sm text-ltek-800">
              On arrival we start with a full ECM scan and live data analysis. Most
              diagnostics are complete within {settings.diagnosticSLAMinutes}{' '}
              minutes, and you will get an estimate with photos to approve from your
              phone before any work begins.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link
              href="/portal"
              className="inline-flex h-11 items-center rounded-lg bg-ltek-600 px-5 text-sm font-medium text-white hover:bg-ltek-700"
            >
              Go to your fleet portal
            </Link>
            <button
              type="button"
              onClick={() => {
                setReference(null);
                setStep(0);
                setServiceId(null);
                setUnitId('');
                setComplaint('');
                setSlot(null);
                setDayOffset(null);
              }}
              className="inline-flex h-11 items-center rounded-lg bg-white px-5 text-sm font-medium text-slate-700 ring-1 shadow-sm ring-slate-300 hover:bg-slate-50"
            >
              Book another truck
            </button>
          </div>
        </CardBody>
      </Card>
    );
  }

  /* ---------------- Wizard ---------------- */

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Book a truck in
        </h1>
        <p className="mt-1 text-slate-600">
          {settings.hours} · {formatPhone(settings.phone)}
        </p>
      </div>

      {/* Progress ------------------------------------------------- */}
      <div className="scroll-thin mb-6 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ol className="flex min-w-max items-center gap-2">
          {STEPS.map((label, index) => (
            <li key={label} className="flex items-center gap-2">
              <div
                className={cn(
                  'flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium',
                  index === step
                    ? 'bg-ltek-600 text-white'
                    : index < step
                      ? 'bg-ltek-50 text-ltek-700'
                      : 'bg-white text-slate-400 ring-1 ring-slate-200',
                )}
              >
                <span
                  className={cn(
                    'tabular flex size-5 items-center justify-center rounded-full text-xs',
                    index === step
                      ? 'bg-white/20'
                      : index < step
                        ? 'bg-ltek-100'
                        : 'bg-slate-100',
                  )}
                >
                  {index < step ? '✓' : index + 1}
                </span>
                {label}
              </div>
              {index < STEPS.length - 1 ? (
                <span
                  className={cn(
                    'h-px w-4',
                    index < step ? 'bg-ltek-300' : 'bg-slate-200',
                  )}
                />
              ) : null}
            </li>
          ))}
        </ol>
      </div>

      <Card>
        <CardBody className="p-5 sm:p-6">
          {/* Step 1 — Service */}
          {step === 0 ? (
            <div>
              <h2 className="mb-1 text-lg font-semibold text-slate-900">
                What does the truck need?
              </h2>
              <p className="mb-4 text-sm text-slate-600">
                Not sure? Pick Diagnostics — we start every job by finding the root
                cause.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SERVICES.map((option) => {
                  const Icon = option.icon;
                  const active = serviceId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setServiceId(option.id);
                        if (option.mobileOnly) setLocation('mobile');
                      }}
                      className={cn(
                        'flex items-start gap-3 rounded-xl p-4 text-left transition-colors',
                        active
                          ? 'bg-ltek-50 ring-2 ring-ltek-500'
                          : 'bg-white ring-1 ring-slate-200 hover:bg-slate-50',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-10 shrink-0 items-center justify-center rounded-lg',
                          active
                            ? 'bg-ltek-600 text-white'
                            : 'bg-slate-100 text-slate-500',
                        )}
                      >
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium text-slate-900">
                          {option.label}
                        </span>
                        <span className="mt-0.5 block text-sm text-slate-600">
                          {option.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Step 2 — Truck */}
          {step === 1 ? (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Which truck?
              </h2>

              <Select
                label="Company"
                value={fleetId}
                onChange={(event) => chooseFleet(event.target.value)}
              >
                <option value="">Select your company…</option>
                {fleets.map((fleet) => (
                  <option key={fleet.id} value={fleet.id}>
                    {fleet.name}
                  </option>
                ))}
              </Select>

              <Select
                label="Unit"
                value={unitId}
                disabled={!fleetId}
                onChange={(event) => setUnitId(event.target.value)}
              >
                <option value="">
                  {fleetId ? 'Select a unit…' : 'Choose your company first'}
                </option>
                {fleetUnits.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    Unit {unit.unitNumber} — {unit.year} {unit.make} {unit.model}
                  </option>
                ))}
              </Select>

              <TextArea
                label="What is the truck doing?"
                rows={4}
                value={complaint}
                onChange={(event) => setComplaint(event.target.value)}
                placeholder="e.g. Check engine light came on and it went into derate on the 905 — driver says power dropped off hard."
                hint="In the driver's words is fine"
              />
            </div>
          ) : null}

          {/* Step 3 — Where */}
          {step === 2 ? (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Where should we work on it?
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setLocation('in_shop')}
                  className={cn(
                    'flex items-start gap-3 rounded-xl p-4 text-left transition-colors',
                    location === 'in_shop'
                      ? 'bg-ltek-50 ring-2 ring-ltek-500'
                      : 'bg-white ring-1 ring-slate-200 hover:bg-slate-50',
                  )}
                >
                  <Building2 className="size-5 shrink-0 text-slate-500" />
                  <span>
                    <span className="block font-medium text-slate-900">
                      Bring it to the shop
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-600">
                      {settings.address.line1}, {settings.address.city}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setLocation('mobile')}
                  className={cn(
                    'flex items-start gap-3 rounded-xl p-4 text-left transition-colors',
                    location === 'mobile'
                      ? 'bg-ltek-50 ring-2 ring-ltek-500'
                      : 'bg-white ring-1 ring-slate-200 hover:bg-slate-50',
                  )}
                >
                  <MapPin className="size-5 shrink-0 text-slate-500" />
                  <span>
                    <span className="block font-medium text-slate-900">
                      Send a mobile technician
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-600">
                      Across San Diego County — a travel charge applies
                    </span>
                  </span>
                </button>
              </div>

              {location === 'mobile' ? (
                <TextInput
                  label="Where is the truck?"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="e.g. Otay Mesa Port of Entry — truck lot, or I-805 S near Palm Ave"
                />
              ) : null}
            </div>
          ) : null}

          {/* Step 4 — When */}
          {step === 3 ? (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">
                When suits you?
              </h2>

              <div>
                <p className="mb-2 text-sm font-medium text-slate-700">Day</p>
                <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {days.map(({ offset, date }) => (
                    <button
                      key={offset}
                      type="button"
                      onClick={() => {
                        setDayOffset(offset);
                        setSlot(null);
                      }}
                      className={cn(
                        'flex min-w-20 shrink-0 flex-col items-center rounded-xl px-3 py-2.5 transition-colors',
                        dayOffset === offset
                          ? 'bg-ltek-600 text-white'
                          : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50',
                      )}
                    >
                      <span className="text-xs opacity-80">
                        {date.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span className="tabular text-lg font-semibold">
                        {date.getDate()}
                      </span>
                      <span className="text-xs opacity-80">
                        {date.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {dayOffset !== null ? (
                <div>
                  <p className="mb-2 text-sm font-medium text-slate-700">
                    Time — {service?.duration ?? 60} minutes estimated
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {slots.map((value) => {
                      const taken = takenSlots.has(value);
                      return (
                        <button
                          key={value}
                          type="button"
                          disabled={taken}
                          onClick={() => setSlot(value)}
                          className={cn(
                            'h-11 rounded-lg text-sm font-medium transition-colors',
                            slot === value
                              ? 'bg-ltek-600 text-white'
                              : taken
                                ? 'cursor-not-allowed bg-slate-100 text-slate-300 line-through'
                                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50',
                          )}
                        >
                          {formatClock(value)}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Greyed-out times are already booked.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Pick a day to see times.</p>
              )}
            </div>
          ) : null}

          {/* Step 5 — Confirm */}
          {step === 4 ? (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Who should we contact?
              </h2>

              <Select
                label="Contact"
                value={contactId}
                onChange={(event) => {
                  setContactId(event.target.value);
                  const next = fleetContacts.find(
                    (c) => c.id === event.target.value,
                  );
                  setContactPhone(next ? formatPhone(next.phone) : '');
                }}
              >
                <option value="">Select a contact…</option>
                {fleetContacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
                  </option>
                ))}
              </Select>

              <TextInput
                label="Mobile number for updates"
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
              />

              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
                <p className="mb-2 text-sm font-semibold text-slate-900">
                  Review
                </p>
                <Summary label="Service" value={service?.label ?? '—'} />
                <Summary label="Company" value={selectedFleet?.name ?? '—'} />
                <Summary
                  label="Unit"
                  value={
                    selectedUnit
                      ? `${selectedUnit.unitNumber} · ${selectedUnit.year} ${selectedUnit.make} ${selectedUnit.model}`
                      : '—'
                  }
                />
                <Summary
                  label="When"
                  value={
                    selectedDay && slot
                      ? `${weekdayDate(selectedDay.date.toISOString())} at ${formatClock(slot)}`
                      : '—'
                  }
                />
                <Summary
                  label="Where"
                  value={
                    location === 'mobile'
                      ? address || 'Mobile — location to confirm'
                      : 'LTEK Diagnostics, Otay Mesa'
                  }
                />
                <Summary label="Contact" value={selectedContact?.name ?? '—'} />
                <div className="mt-2 border-t border-slate-200 pt-2">
                  <p className="text-xs text-slate-500">Reported issue</p>
                  <p className="mt-0.5 text-sm text-slate-700">{complaint}</p>
                </div>
              </div>
            </div>
          ) : null}

          {/* Navigation ------------------------------------------- */}
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-200 pt-5">
            <Button
              variant="secondary"
              size="lg"
              disabled={step === 0}
              icon={<ArrowLeft className="size-4" />}
              onClick={() => setStep((value) => Math.max(0, value - 1))}
            >
              Back
            </Button>

            {step < STEPS.length - 1 ? (
              <Button
                variant="primary"
                size="lg"
                disabled={!canAdvance}
                onClick={() => setStep((value) => value + 1)}
              >
                Continue
                <ArrowRight className="size-4" />
              </Button>
            ) : (
              <Button
                variant="primary"
                size="lg"
                loading={submitting}
                disabled={!canAdvance}
                icon={<CalendarDays className="size-4" />}
                onClick={handleSubmit}
              >
                Request booking
              </Button>
            )}
          </div>

          {!canAdvance ? (
            <p className="mt-2 text-right text-xs text-slate-500">
              {step === 0
                ? 'Choose a service to continue.'
                : step === 1
                  ? 'Select your company, the unit, and describe the issue.'
                  : step === 2
                    ? 'Tell us where the truck is.'
                    : step === 3
                      ? 'Pick a day and a time.'
                      : 'Choose a contact.'}
            </p>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-right text-sm font-medium text-slate-900">
        {value}
      </span>
    </div>
  );
}
