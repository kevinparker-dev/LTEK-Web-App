'use client';

import { format } from 'date-fns';
import { CalendarPlus, MapPin, Warehouse } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { SectionTitle } from '@/components/shared/Chrome';
import { Button } from '@/components/ui/Button';
import { Label, Select, TextArea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { SERVICE_TYPE_LABELS } from '@/lib/constants';
import { duration } from '@/lib/format';
import { delay, useDemo } from '@/lib/store';
import type {
  Bay,
  Contact,
  Fleet,
  ID,
  JobLocation,
  ServiceType,
  StaffMember,
  Unit,
} from '@/lib/types';
import { formatClock, halfHourSlots, type BusinessHours } from './scheduleUtils';

const DURATIONS = [30, 60, 90, 120, 180, 240, 300];

const SERVICE_ORDER = Object.keys(SERVICE_TYPE_LABELS) as ServiceType[];

/** Books a new appointment straight onto the board. */
export function NewAppointmentModal({
  start,
  laneId,
  hours,
  bays,
  fleets,
  contacts,
  units,
  staff,
  onClose,
  onCreated,
}: {
  start: Date;
  laneId: ID;
  hours: BusinessHours;
  bays: Bay[];
  fleets: Fleet[];
  contacts: Contact[];
  units: Unit[];
  staff: StaffMember[];
  onClose: () => void;
  onCreated: (summary: string, scheduledStart: Date) => void;
}) {
  const addAppointment = useDemo((s) => s.addAppointment);

  const shopBays = useMemo(() => bays.filter((b) => b.type !== 'mobile'), [bays]);
  const technicians = useMemo(
    () =>
      staff.filter(
        (member) => member.role === 'technician' || member.role === 'owner',
      ),
    [staff],
  );
  const slots = useMemo(() => halfHourSlots(hours), [hours]);

  const startedMobile = laneId === 'bay-mobile';
  const [location, setLocation] = useState<JobLocation>(
    startedMobile ? 'mobile' : 'in_shop',
  );
  const [bayId, setBayId] = useState<ID>(
    startedMobile ? '' : (shopBays.find((b) => b.id === laneId)?.id ?? ''),
  );
  const [fleetId, setFleetId] = useState<ID>('');
  const [unitId, setUnitId] = useState<ID>('');
  const [contactId, setContactId] = useState<ID>('');
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [minutes, setMinutes] = useState(90);
  const [techId, setTechId] = useState<ID>('');
  const [source, setSource] = useState<'phone' | 'walk_in' | 'online'>('phone');
  const [date, setDate] = useState(format(start, 'yyyy-MM-dd'));
  const [time, setTime] = useState(() => {
    const wanted = format(start, 'HH:mm');
    return halfHourSlots(hours).includes(wanted)
      ? wanted
      : (halfHourSlots(hours)[0] ?? '08:00');
  });
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const fleetUnits = useMemo(
    () => units.filter((unit) => unit.fleetId === fleetId),
    [units, fleetId],
  );
  const fleetContacts = useMemo(
    () => contacts.filter((contact) => contact.fleetId === fleetId),
    [contacts, fleetId],
  );

  const errors = {
    fleet: fleetId === '' ? 'Choose the fleet or owner-operator.' : '',
    unit: unitId === '' ? 'Choose which truck is coming in.' : '',
    contact: contactId === '' ? 'Choose who to keep updated.' : '',
    service:
      serviceTypes.length === 0 ? 'Pick at least one service type.' : '',
    bay:
      location === 'in_shop' && bayId === ''
        ? 'Pick the bay this truck goes into.'
        : '',
  };
  const valid = Object.values(errors).every((message) => message === '');

  function handleFleetChange(nextFleetId: ID) {
    setFleetId(nextFleetId);
    setUnitId('');
    const fleet = fleets.find((f) => f.id === nextFleetId);
    setContactId(fleet?.primaryContactId ?? '');
  }

  function toggleService(type: ServiceType) {
    setServiceTypes((current) =>
      current.includes(type)
        ? current.filter((value) => value !== type)
        : [...current, type],
    );
  }

  function handleLocationChange(next: JobLocation) {
    setLocation(next);
    if (next === 'mobile') {
      setBayId('');
      if (!serviceTypes.includes('mobile_repair')) {
        setServiceTypes((current) => [...current, 'mobile_repair']);
      }
    } else {
      setServiceTypes((current) =>
        current.filter((type) => type !== 'mobile_repair'),
      );
      if (bayId === '') setBayId(shopBays[0]?.id ?? '');
    }
  }

  async function handleSubmit() {
    setShowErrors(true);
    if (!valid || saving) return;

    setSaving(true);
    await delay();
    const scheduledStart = new Date(`${date}T${time}:00`);
    addAppointment({
      fleetId,
      unitId,
      contactId,
      serviceTypes,
      location,
      scheduledStart: scheduledStart.toISOString(),
      estimatedDuration: minutes,
      bayId: location === 'mobile' ? 'bay-mobile' : bayId,
      techId: techId === '' ? undefined : techId,
      status: 'confirmed',
      source,
      notes: notes.trim() === '' ? undefined : notes.trim(),
    });
    setSaving(false);

    const unit = units.find((u) => u.id === unitId);
    onCreated(
      `Unit ${unit?.unitNumber ?? ''} booked for ${format(
        scheduledStart,
        'EEE, MMM d',
      )} at ${format(scheduledStart, 'h:mm a')}.`,
      scheduledStart,
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="New appointment"
      subtitle={`${format(new Date(`${date}T${time}:00`), 'EEE, MMM d')} · ${formatClock(
        time,
      )}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={saving}
            icon={<CalendarPlus className="size-4" />}
            onClick={handleSubmit}
          >
            Book appointment
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Select
              label="Fleet"
              value={fleetId}
              onChange={(event) => handleFleetChange(event.target.value)}
            >
              <option value="">Select a fleet…</option>
              {fleets.map((fleet) => (
                <option key={fleet.id} value={fleet.id}>
                  {fleet.name}
                </option>
              ))}
            </Select>
            <FieldError show={showErrors} message={errors.fleet} />
          </div>

          <div>
            <Select
              label="Unit"
              value={unitId}
              disabled={fleetId === ''}
              onChange={(event) => setUnitId(event.target.value)}
            >
              <option value="">
                {fleetId === '' ? 'Choose a fleet first' : 'Select a unit…'}
              </option>
              {fleetUnits.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  Unit {unit.unitNumber} · {unit.year} {unit.make} {unit.model}
                </option>
              ))}
            </Select>
            <FieldError show={showErrors} message={errors.unit} />
          </div>

          <div>
            <Select
              label="Contact"
              value={contactId}
              disabled={fleetId === ''}
              onChange={(event) => setContactId(event.target.value)}
            >
              <option value="">
                {fleetId === '' ? 'Choose a fleet first' : 'Select a contact…'}
              </option>
              {fleetContacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.name}
                </option>
              ))}
            </Select>
            <FieldError show={showErrors} message={errors.contact} />
          </div>

          <Select
            label="Booked via"
            value={source}
            onChange={(event) =>
              setSource(event.target.value as typeof source)
            }
          >
            <option value="phone">Phone</option>
            <option value="walk_in">Walk-in</option>
            <option value="online">Online</option>
          </Select>
        </div>

        <div>
          <Label>Service types</Label>
          <div className="flex flex-wrap gap-1.5">
            {SERVICE_ORDER.map((type) => {
              const active = serviceTypes.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleService(type)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors',
                    active
                      ? 'bg-ltek-600 text-white ring-ltek-600'
                      : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
                  )}
                >
                  {SERVICE_TYPE_LABELS[type]}
                </button>
              );
            })}
          </div>
          <FieldError show={showErrors} message={errors.service} />
        </div>

        <div>
          <SectionTitle>Where the work happens</SectionTitle>
          <div className="grid gap-2 sm:grid-cols-2">
            <LocationCard
              active={location === 'in_shop'}
              onClick={() => handleLocationChange('in_shop')}
              icon={<Warehouse className="size-4" />}
              title="In shop"
              detail="Truck comes to Otay Mesa and takes a bay"
            />
            <LocationCard
              active={location === 'mobile'}
              onClick={() => handleLocationChange('mobile')}
              icon={<MapPin className="size-4" />}
              title="Mobile / roadside"
              detail="Our mobile unit goes to the truck"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="new-appt-date">Date</Label>
            <input
              id="new-appt-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 ring-1 ring-slate-300 focus:ring-2 focus:ring-ltek-500"
            />
          </div>

          <Select
            label="Start time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          >
            {slots.map((slot) => (
              <option key={slot} value={slot}>
                {formatClock(slot)}
              </option>
            ))}
          </Select>

          <Select
            label="Duration"
            value={String(minutes)}
            onChange={(event) => setMinutes(Number(event.target.value))}
          >
            {DURATIONS.map((value) => (
              <option key={value} value={value}>
                {duration(value)}
              </option>
            ))}
          </Select>

          {location === 'in_shop' ? (
            <div>
              <Select
                label="Bay"
                value={bayId}
                onChange={(event) => setBayId(event.target.value)}
              >
                <option value="">Select a bay…</option>
                {shopBays.map((bay) => (
                  <option key={bay.id} value={bay.id}>
                    {bay.name}
                  </option>
                ))}
              </Select>
              <FieldError show={showErrors} message={errors.bay} />
            </div>
          ) : (
            <div>
              <Label>Bay</Label>
              <p className="rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-800 ring-1 ring-violet-200">
                Mobile Unit
              </p>
            </div>
          )}
        </div>

        <Select
          label="Technician"
          hint="Optional — assign later if you prefer"
          value={techId}
          onChange={(event) => setTechId(event.target.value)}
        >
          <option value="">Assign later</option>
          {technicians.map((tech) => (
            <option key={tech.id} value={tech.id}>
              {tech.name}
            </option>
          ))}
        </Select>

        <TextArea
          label="Notes"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="What is the truck doing? Anything the tech should know before it arrives."
        />
      </div>
    </Modal>
  );
}

function FieldError({ show, message }: { show: boolean; message: string }) {
  if (!show || message === '') return null;
  return <p className="mt-1 text-xs font-medium text-red-600">{message}</p>;
}

function LocationCard({
  active,
  onClick,
  icon,
  title,
  detail,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex items-start gap-2.5 rounded-lg p-3 text-left ring-1 transition-colors',
        active
          ? 'bg-ltek-50 ring-2 ring-ltek-500'
          : 'bg-white ring-slate-300 hover:bg-slate-50',
      )}
    >
      <span className={active ? 'text-ltek-600' : 'text-slate-400'}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-900">{title}</span>
        <span className="block text-xs text-slate-500">{detail}</span>
      </span>
    </button>
  );
}
