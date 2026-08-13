/**
 * Ties complaints, fault codes and parts to the same vehicle system.
 *
 * Without this the generator can pair a coolant-temperature complaint with a
 * battery replacement — nonsense to anyone who works on trucks. Every estimate
 * line must trace back to the system the driver actually complained about.
 */

import { COMPLAINTS, PARTS, type PartSeed } from './catalog';
import { FAULT_CODE_CATALOG, type FaultCodeCatalogEntry } from './faultCodes';

/** Systems shared across complaints, fault codes and parts. */
export type VehicleSystem =
  | 'aftertreatment'
  | 'emissions'
  | 'engine'
  | 'cooling'
  | 'fuel'
  | 'air_intake'
  | 'electrical'
  | 'transmission'
  | 'brakes'
  | 'suspension'
  | 'tires'
  | 'hvac'
  | 'general';

/** Complaint text → the system a technician would investigate. */
const COMPLAINT_SYSTEM: Record<string, VehicleSystem> = {
  'Check engine light on, truck went into derate on the 905 — power dropped off hard.':
    'aftertreatment',
  'DEF light flashing and dash says 5 mph derate in 2 hours. Driver parked it at the yard.':
    'aftertreatment',
  'Regen keeps failing. Driver says it starts one then shuts it down after a few minutes.':
    'aftertreatment',
  'Loss of power going up the grade, black smoke under load.': 'air_intake',
  'Air brakes slow to build, warning buzzer stays on longer than normal in the morning.':
    'brakes',
  'Coolant temp climbing on grades, driver had to shut down twice.': 'cooling',
  'A/C blowing warm, driver says it worked last week.': 'hvac',
  'Hard start when cold, cranks a long time before it catches.': 'fuel',
  'Due for annual DOT inspection before it goes back on dispatch.': 'general',
  'Scheduled PM service — oil, filters, and full multipoint.': 'general',
  'BIT inspection due this month per fleet compliance schedule.': 'general',
  'CARB Clean Truck Check — needs OBD test and certificate.': 'emissions',
  'Dash lights flickering and battery light comes on intermittently.': 'electrical',
  'Transmission slipping between 6th and 7th under load.': 'transmission',
  'Air leak somewhere on the passenger side, drops overnight.': 'brakes',
  'Front end wandering, driver fighting the wheel on the freeway.': 'suspension',
  'Coolant leak — puddle under the truck at the yard this morning.': 'cooling',
  'Truck down at the Otay port of entry, will not build air. Needs roadside.':
    'brakes',
  'Broke down on I-805 shoulder, no power, dash went dark. Roadside call.':
    'electrical',
  'Exhaust smell in the cab, driver reporting headaches.': 'engine',
};

/** Part number → the system that part belongs to. */
const PART_SYSTEM: Record<string, VehicleSystem> = {
  A6804903392: 'aftertreatment', // DPF filter
  A2C9640030001: 'aftertreatment', // DEF doser
  A0004902250: 'aftertreatment', // DEF pump
  A2C1571480001: 'aftertreatment', // NOx inlet
  A2C1571490001: 'aftertreatment', // NOx outlet
  '4384379': 'aftertreatment', // DPF differential pressure sensor
  '5601330': 'emissions', // EGR valve
  '5601138': 'emissions', // EGR cooler
  HE400VG: 'air_intake', // VGT turbo
  '5579415RX': 'fuel', // injector set
  '5594603': 'fuel', // HP fuel pump
  '4089909': 'cooling', // water pump
  '4936026': 'cooling', // thermostat
  '2586580C91': 'cooling', // radiator
  '5289360': 'brakes', // air compressor
  BW109994: 'brakes', // air dryer
  BW802658: 'brakes', // brake chamber
  'H-3175': 'brakes', // slack adjuster
  M4707ES2: 'brakes', // shoe & lining
  M3922X: 'brakes', // brake drum
  'BR-R213': 'tires',
  'BR-M710': 'tires',
  '8600310': 'electrical', // alternator
  '8200035': 'electrical', // starter
  'ND-31AGM': 'electrical', // battery
  ABPN83304018: 'hvac', // A/C compressor
  ABPN20A101334: 'hvac', // A/C condenser
  'KP-2085': 'suspension', // kingpin kit
  M85056: 'suspension', // shock
  LF9080: 'general',
  FS1098: 'general',
  AF25550: 'general',
  WF2076: 'general',
  'SH-15W40': 'general',
  'DEF-25': 'general',
};

export function systemForComplaint(complaint: string): VehicleSystem {
  return COMPLAINT_SYSTEM[complaint] ?? 'general';
}

export function systemForPart(part: PartSeed): VehicleSystem {
  return PART_SYSTEM[part.partNumber] ?? 'general';
}

/**
 * Parts that a technician would fit for this system. Falls back to any
 * labour-bearing part so a caller always gets something sensible.
 */
export function partsForSystem(system: VehicleSystem): PartSeed[] {
  const matches = PARTS.filter(
    (part) => systemForPart(part) === system && part.laborHours > 0,
  );
  return matches.length > 0
    ? matches
    : PARTS.filter((part) => part.laborHours > 0);
}

/**
 * Fault codes plausible for this system. Complaint systems that have no direct
 * fault-code equivalent (brakes, tyres, HVAC) fall back to the broad engine and
 * electrical sets, which is what an ECM scan would actually surface.
 */
export function faultCodesForSystem(
  system: VehicleSystem,
): FaultCodeCatalogEntry[] {
  const direct = FAULT_CODE_CATALOG.filter((entry) => entry.system === system);
  if (direct.length > 0) return direct;

  const fallback = FAULT_CODE_CATALOG.filter(
    (entry) => entry.system === 'engine' || entry.system === 'electrical',
  );
  return fallback.length > 0 ? fallback : FAULT_CODE_CATALOG;
}

/** Every complaint in the catalog, paired with its system. */
export const COMPLAINT_SYSTEMS = COMPLAINTS.map((complaint) => ({
  ...complaint,
  system: systemForComplaint(complaint.complaint),
}));
