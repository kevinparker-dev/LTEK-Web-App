/**
 * Source material for the demo dataset.
 *
 * Everything here is chosen to look right to a diesel shop owner: real truck
 * and engine pairings, real border-freight company names for the Otay Mesa
 * corridor, real part numbers and prices, and complaints in the words a driver
 * would actually use.
 */

import type {
  Bay,
  DiagnosticTool,
  MessageTemplate,
  ServiceType,
  ShopSettings,
  StaffMember,
  UnitType,
} from '@/lib/types';

/* ------------------------------------------------------------------ */
/* The shop                                                            */
/* ------------------------------------------------------------------ */

export const SHOP: ShopSettings = {
  name: 'LTEK Diagnostics',
  tagline: "We Don't Guess. We Diagnose.",
  address: {
    line1: '1550 Balchen Way',
    city: 'San Diego',
    state: 'CA',
    zip: '92154',
  },
  phone: '6198480459',
  email: 'service@ltekdiagnostics.com',
  website: 'ltekdiagnostics.com',
  hours: 'Mon–Fri 8:00am – 5:00pm',
  laborRates: { diagnostic: 165, repair: 155, mobile: 185 },
  taxRate: 0.0775,
  diagnosticSLAMinutes: 60,
  turnaroundSLAHours: 24,
};

export const STAFF: StaffMember[] = [
  {
    id: 'stf-louie',
    name: 'Louie Reyes',
    role: 'owner',
    email: 'louie@ltekdiagnostics.com',
    phone: '6198480459',
    initials: 'LR',
    certifications: [
      'ASE T2 — Diesel Engines',
      'ASE T8 — PM Inspection',
      'CARB Clean Truck Check Certified',
      'Cummins Certified Technician',
    ],
    specialties: ['cummins_insite', 'detroit_dddl', 'paccar_davie'],
    active: true,
    hourlyRate: 0,
    hiredAt: '2016-03-01',
  },
  {
    id: 'stf-sebastian',
    name: 'Sebastian Ortega',
    role: 'technician',
    email: 'sebastian@ltekdiagnostics.com',
    phone: '6195512207',
    initials: 'SO',
    certifications: [
      'ASE T2 — Diesel Engines',
      'ASE T4 — Brakes',
      'Detroit Diesel Certified',
    ],
    specialties: ['detroit_dddl', 'generic_j1939'],
    active: true,
    hourlyRate: 44,
    hiredAt: '2019-06-17',
  },
  {
    id: 'stf-beto',
    name: 'Beto Alvarez',
    role: 'technician',
    email: 'beto@ltekdiagnostics.com',
    phone: '6195512208',
    initials: 'BA',
    certifications: [
      'ASE T2 — Diesel Engines',
      'ASE T6 — Electrical',
      'CARB Clean Truck Check Certified',
    ],
    specialties: ['cummins_insite', 'volvo_vocom'],
    active: true,
    hourlyRate: 46,
    hiredAt: '2018-02-05',
  },
  {
    id: 'stf-raul',
    name: 'Raul Menchaca',
    role: 'technician',
    email: 'raul@ltekdiagnostics.com',
    phone: '6195512209',
    initials: 'RM',
    certifications: ['ASE T4 — Brakes', 'ASE T8 — PM Inspection'],
    specialties: ['paccar_davie', 'generic_j1939'],
    active: true,
    hourlyRate: 41,
    hiredAt: '2021-09-13',
  },
  {
    id: 'stf-danny',
    name: 'Danny Cruz',
    role: 'technician',
    email: 'danny@ltekdiagnostics.com',
    phone: '6195512210',
    initials: 'DC',
    certifications: [
      'ASE T2 — Diesel Engines',
      'ASE T7 — HVAC',
      'Mobile Service Certified',
    ],
    specialties: ['generic_j1939', 'hino_dx', 'navistar'],
    active: true,
    hourlyRate: 45,
    hiredAt: '2020-11-02',
  },
  {
    id: 'stf-victor',
    name: 'Victor Salinas',
    role: 'service_advisor',
    email: 'victor@ltekdiagnostics.com',
    phone: '6195512211',
    initials: 'VS',
    certifications: ['ASE C1 — Service Consultant'],
    specialties: [],
    active: true,
    hiredAt: '2020-01-20',
  },
  {
    id: 'stf-marisol',
    name: 'Marisol Vega',
    role: 'service_advisor',
    email: 'marisol@ltekdiagnostics.com',
    phone: '6195512212',
    initials: 'MV',
    certifications: ['ASE C1 — Service Consultant'],
    specialties: [],
    active: true,
    hiredAt: '2022-04-11',
  },
  {
    id: 'stf-karen',
    name: 'Karen Whitfield',
    role: 'manager',
    email: 'karen@ltekdiagnostics.com',
    phone: '6195512213',
    initials: 'KW',
    certifications: [],
    specialties: [],
    active: true,
    hiredAt: '2021-01-11',
  },
];

export const ADVISOR_IDS = ['stf-victor', 'stf-marisol'];
export const TECH_IDS = [
  'stf-sebastian',
  'stf-beto',
  'stf-raul',
  'stf-danny',
  'stf-louie',
];
export const MOBILE_TECH_IDS = ['stf-danny', 'stf-raul'];

export const BAYS: Bay[] = [
  { id: 'bay-1', name: 'Bay 1 — Heavy', type: 'heavy' },
  { id: 'bay-2', name: 'Bay 2 — Heavy', type: 'heavy' },
  { id: 'bay-3', name: 'Bay 3 — Diagnostic', type: 'standard' },
  { id: 'bay-4', name: 'Bay 4 — Service', type: 'standard' },
  { id: 'bay-5', name: 'Bay 5 — Inspection', type: 'standard' },
  { id: 'bay-mobile', name: 'Mobile Unit', type: 'mobile' },
];

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

export interface FleetSeed {
  id: string;
  name: string;
  type: 'fleet' | 'owner_operator';
  unitCount: number;
  dotNumber: string;
  city: string;
  zip: string;
  street: string;
  terms: 'due_on_receipt' | 'net_15' | 'net_30' | 'net_45';
  consolidated: boolean;
  requiresPO: boolean;
  autoApproveLimit?: number;
  advisorId: string;
  contacts: {
    name: string;
    role:
      | 'fleet_manager'
      | 'owner'
      | 'dispatcher'
      | 'driver'
      | 'accounts_payable';
    canApprove: boolean;
    approvalLimit?: number;
  }[];
}

export const FLEET_SEEDS: FleetSeed[] = [
  {
    id: 'flt-otay-mesa-logistics',
    name: 'Otay Mesa Logistics LLC',
    type: 'fleet',
    unitCount: 18,
    dotNumber: '2841166',
    street: '8965 Siempre Viva Rd',
    city: 'San Diego',
    zip: '92154',
    terms: 'net_30',
    consolidated: true,
    requiresPO: true,
    autoApproveLimit: 750,
    advisorId: 'stf-victor',
    contacts: [
      { name: 'Adriana Cortés', role: 'fleet_manager', canApprove: true, approvalLimit: 8000 },
      { name: 'Miguel Fuentes', role: 'dispatcher', canApprove: false },
      { name: 'Denise Harmon', role: 'accounts_payable', canApprove: false },
    ],
  },
  {
    id: 'flt-border-freight',
    name: 'Border Freight Systems',
    type: 'fleet',
    unitCount: 14,
    dotNumber: '3127884',
    street: '2245 Enrico Fermi Dr',
    city: 'San Diego',
    zip: '92154',
    terms: 'net_30',
    consolidated: true,
    requiresPO: false,
    autoApproveLimit: 500,
    advisorId: 'stf-marisol',
    contacts: [
      { name: 'Trent Whitlock', role: 'fleet_manager', canApprove: true, approvalLimit: 12000 },
      { name: 'Rosa Iglesias', role: 'accounts_payable', canApprove: false },
    ],
  },
  {
    id: 'flt-rincon-produce',
    name: 'Rincon Produce Transport',
    type: 'fleet',
    unitCount: 11,
    dotNumber: '2996410',
    street: '1420 Airway Rd',
    city: 'San Diego',
    zip: '92154',
    terms: 'net_15',
    consolidated: true,
    requiresPO: false,
    advisorId: 'stf-victor',
    contacts: [
      { name: 'Hector Balderas', role: 'owner', canApprove: true },
      { name: 'Yolanda Prieto', role: 'dispatcher', canApprove: true, approvalLimit: 2500 },
    ],
  },
  {
    id: 'flt-pacific-rim-drayage',
    name: 'Pacific Rim Drayage Co.',
    type: 'fleet',
    unitCount: 22,
    dotNumber: '3345219',
    street: '7150 Otay Mesa Rd',
    city: 'San Diego',
    zip: '92154',
    terms: 'net_45',
    consolidated: true,
    requiresPO: true,
    autoApproveLimit: 1000,
    advisorId: 'stf-marisol',
    contacts: [
      { name: 'Gwen Nakamura', role: 'fleet_manager', canApprove: true, approvalLimit: 15000 },
      { name: 'Curtis Boyle', role: 'dispatcher', canApprove: false },
      { name: 'Priya Raghavan', role: 'accounts_payable', canApprove: false },
    ],
  },
  {
    id: 'flt-sunbelt-cold-chain',
    name: 'Sunbelt Cold Chain',
    type: 'fleet',
    unitCount: 9,
    dotNumber: '3080577',
    street: '9200 Kerns St',
    city: 'San Diego',
    zip: '92154',
    terms: 'net_30',
    consolidated: false,
    requiresPO: false,
    advisorId: 'stf-victor',
    contacts: [
      { name: 'Bianca Serrano', role: 'fleet_manager', canApprove: true, approvalLimit: 6000 },
      { name: 'Owen Pruitt', role: 'driver', canApprove: false },
    ],
  },
  {
    id: 'flt-vela-brothers',
    name: 'Vela Brothers Trucking',
    type: 'fleet',
    unitCount: 7,
    dotNumber: '2733901',
    street: '3105 Marconi Dr',
    city: 'San Diego',
    zip: '92154',
    terms: 'net_15',
    consolidated: false,
    requiresPO: false,
    advisorId: 'stf-marisol',
    contacts: [
      { name: 'Ernesto Vela', role: 'owner', canApprove: true },
      { name: 'Frank Vela', role: 'dispatcher', canApprove: true, approvalLimit: 3000 },
    ],
  },
  {
    id: 'flt-cortez-heavy-haul',
    name: 'Cortez Heavy Haul',
    type: 'fleet',
    unitCount: 6,
    dotNumber: '3211744',
    street: '660 Marsat Ct',
    city: 'Chula Vista',
    zip: '91911',
    terms: 'due_on_receipt',
    consolidated: false,
    requiresPO: false,
    advisorId: 'stf-victor',
    contacts: [
      { name: 'Ruben Cortez', role: 'owner', canApprove: true },
    ],
  },
  {
    id: 'flt-mesa-verde-dist',
    name: 'Mesa Verde Distribution',
    type: 'fleet',
    unitCount: 12,
    dotNumber: '3159082',
    street: '2380 Britannia Blvd',
    city: 'San Diego',
    zip: '92154',
    terms: 'net_30',
    consolidated: true,
    requiresPO: true,
    autoApproveLimit: 600,
    advisorId: 'stf-marisol',
    contacts: [
      { name: 'Sandra Okonkwo', role: 'fleet_manager', canApprove: true, approvalLimit: 9000 },
      { name: 'Luis Terrazas', role: 'accounts_payable', canApprove: false },
    ],
  },
  {
    id: 'flt-delgado',
    name: 'Ramon Delgado',
    type: 'owner_operator',
    unitCount: 1,
    dotNumber: '3624118',
    street: '1877 Cactus Rd',
    city: 'San Diego',
    zip: '92154',
    terms: 'due_on_receipt',
    consolidated: false,
    requiresPO: false,
    advisorId: 'stf-victor',
    contacts: [{ name: 'Ramon Delgado', role: 'owner', canApprove: true }],
  },
  {
    id: 'flt-okafor',
    name: 'T. Okafor Hauling',
    type: 'owner_operator',
    unitCount: 2,
    dotNumber: '3702845',
    street: '440 Third Ave',
    city: 'Chula Vista',
    zip: '91910',
    terms: 'due_on_receipt',
    consolidated: false,
    requiresPO: false,
    advisorId: 'stf-marisol',
    contacts: [{ name: 'Tunde Okafor', role: 'owner', canApprove: true }],
  },
  {
    id: 'flt-ruiz',
    name: 'Salvador Ruiz Trucking',
    type: 'owner_operator',
    unitCount: 2,
    dotNumber: '3588470',
    street: '755 Beyer Way',
    city: 'San Diego',
    zip: '92154',
    terms: 'due_on_receipt',
    consolidated: false,
    requiresPO: false,
    advisorId: 'stf-victor',
    contacts: [{ name: 'Salvador Ruiz', role: 'owner', canApprove: true }],
  },
];

/* ------------------------------------------------------------------ */
/* Equipment                                                           */
/* ------------------------------------------------------------------ */

export interface ChassisSpec {
  make: string;
  model: string;
  type: UnitType;
  engines: { make: string; model: string }[];
  yearRange: [number, number];
}

export const CHASSIS: ChassisSpec[] = [
  {
    make: 'Freightliner',
    model: 'Cascadia 126',
    type: 'tractor',
    engines: [
      { make: 'Detroit Diesel', model: 'DD15' },
      { make: 'Detroit Diesel', model: 'DD13' },
      { make: 'Cummins', model: 'X15' },
    ],
    yearRange: [2017, 2024],
  },
  {
    make: 'Peterbilt',
    model: '579',
    type: 'tractor',
    engines: [
      { make: 'PACCAR', model: 'MX-13' },
      { make: 'Cummins', model: 'X15' },
    ],
    yearRange: [2018, 2024],
  },
  {
    make: 'Kenworth',
    model: 'T680',
    type: 'tractor',
    engines: [
      { make: 'PACCAR', model: 'MX-13' },
      { make: 'Cummins', model: 'X15' },
    ],
    yearRange: [2017, 2024],
  },
  {
    make: 'Volvo',
    model: 'VNL 760',
    type: 'tractor',
    engines: [
      { make: 'Volvo', model: 'D13' },
      { make: 'Volvo', model: 'D11' },
    ],
    yearRange: [2018, 2023],
  },
  {
    make: 'International',
    model: 'LT625',
    type: 'tractor',
    engines: [
      { make: 'Cummins', model: 'X15' },
      { make: 'International', model: 'A26' },
    ],
    yearRange: [2018, 2023],
  },
  {
    make: 'Hino',
    model: '268A',
    type: 'straight_truck',
    engines: [{ make: 'Hino', model: 'J08E-VB' }],
    yearRange: [2016, 2022],
  },
  {
    make: 'Freightliner',
    model: 'M2 106',
    type: 'straight_truck',
    engines: [{ make: 'Cummins', model: 'B6.7' }],
    yearRange: [2017, 2023],
  },
  {
    make: 'Utility',
    model: '3000R Reefer',
    type: 'trailer',
    engines: [],
    yearRange: [2016, 2023],
  },
  {
    make: 'Great Dane',
    model: 'Everest CL',
    type: 'trailer',
    engines: [],
    yearRange: [2015, 2022],
  },
  {
    make: 'Wabash',
    model: 'DuraPlate 53ft',
    type: 'trailer',
    engines: [],
    yearRange: [2015, 2023],
  },
];

/** Which OEM software a given engine needs — used on diagnostic sessions. */
export const ENGINE_TOOL: Record<string, DiagnosticTool> = {
  Cummins: 'cummins_insite',
  'Detroit Diesel': 'detroit_dddl',
  PACCAR: 'paccar_davie',
  Volvo: 'volvo_vocom',
  Hino: 'hino_dx',
  International: 'navistar',
};

/* ------------------------------------------------------------------ */
/* Work                                                                */
/* ------------------------------------------------------------------ */

export interface ComplaintSeed {
  complaint: string;
  serviceTypes: ServiceType[];
}

export const COMPLAINTS: ComplaintSeed[] = [
  {
    complaint:
      'Check engine light on, truck went into derate on the 905 — power dropped off hard.',
    serviceTypes: ['diagnostics', 'aftertreatment'],
  },
  {
    complaint:
      'DEF light flashing and dash says 5 mph derate in 2 hours. Driver parked it at the yard.',
    serviceTypes: ['diagnostics', 'def_system'],
  },
  {
    complaint:
      'Regen keeps failing. Driver says it starts one then shuts it down after a few minutes.',
    serviceTypes: ['diagnostics', 'aftertreatment'],
  },
  {
    complaint: 'Loss of power going up the grade, black smoke under load.',
    serviceTypes: ['diagnostics', 'engine'],
  },
  {
    complaint:
      'Air brakes slow to build, warning buzzer stays on longer than normal in the morning.',
    serviceTypes: ['brakes'],
  },
  {
    complaint: 'Coolant temp climbing on grades, driver had to shut down twice.',
    serviceTypes: ['diagnostics', 'engine'],
  },
  {
    complaint: 'A/C blowing warm, driver says it worked last week.',
    serviceTypes: ['hvac'],
  },
  {
    complaint: 'Hard start when cold, cranks a long time before it catches.',
    serviceTypes: ['diagnostics', 'engine'],
  },
  {
    complaint: 'Due for annual DOT inspection before it goes back on dispatch.',
    serviceTypes: ['inspection'],
  },
  {
    complaint: 'Scheduled PM service — oil, filters, and full multipoint.',
    serviceTypes: ['pm_service'],
  },
  {
    complaint: 'BIT inspection due this month per fleet compliance schedule.',
    serviceTypes: ['inspection'],
  },
  {
    complaint: 'CARB Clean Truck Check — needs OBD test and certificate.',
    serviceTypes: ['inspection'],
  },
  {
    complaint:
      'Dash lights flickering and battery light comes on intermittently.',
    serviceTypes: ['diagnostics', 'electrical'],
  },
  {
    complaint: 'Transmission slipping between 6th and 7th under load.',
    serviceTypes: ['diagnostics', 'transmission'],
  },
  {
    complaint: 'Air leak somewhere on the passenger side, drops overnight.',
    serviceTypes: ['brakes'],
  },
  {
    complaint: 'Front end wandering, driver fighting the wheel on the freeway.',
    serviceTypes: ['suspension'],
  },
  {
    complaint: 'Coolant leak — puddle under the truck at the yard this morning.',
    serviceTypes: ['diagnostics', 'engine'],
  },
  {
    complaint:
      'Truck down at the Otay port of entry, will not build air. Needs roadside.',
    serviceTypes: ['mobile_repair', 'brakes'],
  },
  {
    complaint:
      'Broke down on I-805 shoulder, no power, dash went dark. Roadside call.',
    serviceTypes: ['mobile_repair', 'electrical'],
  },
  {
    complaint: 'Exhaust smell in the cab, driver reporting headaches.',
    serviceTypes: ['diagnostics', 'engine'],
  },
];

export interface PartSeed {
  name: string;
  partNumber: string;
  price: number;
  laborHours: number;
}

export const PARTS: PartSeed[] = [
  { name: 'DPF Filter Assembly', partNumber: 'A6804903392', price: 1845, laborHours: 3.5 },
  { name: 'DEF Doser Injector', partNumber: 'A2C9640030001', price: 612, laborHours: 1.5 },
  { name: 'DEF Pump Module', partNumber: 'A0004902250', price: 918, laborHours: 2.5 },
  { name: 'NOx Sensor — Inlet', partNumber: 'A2C1571480001', price: 486, laborHours: 1.2 },
  { name: 'NOx Sensor — Outlet', partNumber: 'A2C1571490001', price: 498, laborHours: 1.2 },
  { name: 'DPF Differential Pressure Sensor', partNumber: '4384379', price: 214, laborHours: 0.8 },
  { name: 'EGR Valve Assembly', partNumber: '5601330', price: 1120, laborHours: 4 },
  { name: 'EGR Cooler', partNumber: '5601138', price: 1685, laborHours: 6.5 },
  { name: 'Turbocharger — VGT', partNumber: 'HE400VG', price: 2760, laborHours: 5.5 },
  { name: 'Injector Set (6)', partNumber: '5579415RX', price: 2395, laborHours: 6 },
  { name: 'High Pressure Fuel Pump', partNumber: '5594603', price: 1480, laborHours: 4.5 },
  { name: 'Water Pump', partNumber: '4089909', price: 385, laborHours: 2.5 },
  { name: 'Thermostat Kit', partNumber: '4936026', price: 96, laborHours: 1.5 },
  { name: 'Radiator Assembly', partNumber: '2586580C91', price: 1340, laborHours: 5 },
  { name: 'Air Compressor', partNumber: '5289360', price: 1075, laborHours: 4 },
  { name: 'Air Dryer Cartridge', partNumber: 'BW109994', price: 128, laborHours: 0.8 },
  { name: 'Brake Chamber 30/30', partNumber: 'BW802658', price: 142, laborHours: 1 },
  { name: 'Slack Adjuster — Automatic', partNumber: 'H-3175', price: 118, laborHours: 0.9 },
  { name: 'Brake Shoe & Lining Kit (axle)', partNumber: 'M4707ES2', price: 268, laborHours: 2.5 },
  { name: 'Brake Drum', partNumber: 'M3922X', price: 195, laborHours: 1.2 },
  { name: 'Steer Tire 295/75R22.5', partNumber: 'BR-R213', price: 512, laborHours: 0.7 },
  { name: 'Drive Tire 11R22.5', partNumber: 'BR-M710', price: 468, laborHours: 0.7 },
  { name: 'Alternator 160A', partNumber: '8600310', price: 545, laborHours: 1.8 },
  { name: 'Starter Motor', partNumber: '8200035', price: 690, laborHours: 2.2 },
  { name: 'Battery — Group 31 (each)', partNumber: 'ND-31AGM', price: 235, laborHours: 0.4 },
  { name: 'A/C Compressor', partNumber: 'ABPN83304018', price: 495, laborHours: 3 },
  { name: 'A/C Condenser', partNumber: 'ABPN20A101334', price: 342, laborHours: 2.2 },
  { name: 'Kingpin Repair Kit', partNumber: 'KP-2085', price: 385, laborHours: 6 },
  { name: 'Shock Absorber (each)', partNumber: 'M85056', price: 88, laborHours: 0.6 },
  { name: 'Engine Oil Filter', partNumber: 'LF9080', price: 42, laborHours: 0 },
  { name: 'Fuel Filter Kit', partNumber: 'FS1098', price: 78, laborHours: 0 },
  { name: 'Air Filter Element', partNumber: 'AF25550', price: 96, laborHours: 0 },
  { name: 'Coolant Filter', partNumber: 'WF2076', price: 34, laborHours: 0 },
  { name: 'Engine Oil — 15W-40 (gal)', partNumber: 'SH-15W40', price: 22, laborHours: 0 },
  { name: 'DEF Fluid (2.5 gal)', partNumber: 'DEF-25', price: 18, laborHours: 0 },
];

/* ------------------------------------------------------------------ */
/* Messaging                                                           */
/* ------------------------------------------------------------------ */

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tmpl-checked-in',
    name: 'Truck checked in',
    channel: 'sms',
    body: 'LTEK Diagnostics: Unit {{unit}} is checked in and going into diagnostics now. We will have findings for you within the hour.',
  },
  {
    id: 'tmpl-estimate-ready',
    name: 'Estimate ready for approval',
    channel: 'sms',
    body: 'LTEK Diagnostics: Diagnosis complete on Unit {{unit}}. Your estimate with photos is ready to review and approve here: {{link}}',
  },
  {
    id: 'tmpl-approved',
    name: 'Work approved — starting',
    channel: 'sms',
    body: 'LTEK Diagnostics: Thanks {{name}} — approval received on Unit {{unit}}. We are starting the work now and will update you when it is complete.',
  },
  {
    id: 'tmpl-parts-delay',
    name: 'Waiting on parts',
    channel: 'sms',
    body: 'LTEK Diagnostics: Update on Unit {{unit}} — we are waiting on a part scheduled to arrive {{date}}. We will resume as soon as it lands.',
  },
  {
    id: 'tmpl-ready',
    name: 'Ready for pickup',
    channel: 'sms',
    body: 'LTEK Diagnostics: Unit {{unit}} is finished, road tested, and ready for pickup. Total downtime {{downtime}}.',
  },
  {
    id: 'tmpl-compliance',
    name: 'Compliance reminder',
    channel: 'sms',
    body: 'LTEK Diagnostics: Reminder — Unit {{unit}} has a {{inspection}} due {{date}}. Reply or call (619) 848-0459 to get it on the schedule.',
  },
  {
    id: 'tmpl-invoice',
    name: 'Invoice sent',
    channel: 'email',
    body: 'Invoice {{invoice}} for Unit {{unit}} is attached. Terms {{terms}}. Thank you for your business — LTEK Diagnostics.',
  },
];

/* ------------------------------------------------------------------ */
/* Imagery                                                             */
/* ------------------------------------------------------------------ */

/**
 * Inspection evidence photos. Local SVG illustrations rather than remote
 * images, so the prototype renders identically offline and on any network.
 */
export const EVIDENCE_PHOTOS = [
  '/evidence/dpf-soot.svg',
  '/evidence/brake-lining.svg',
  '/evidence/tire-wear.svg',
  '/evidence/coolant-leak.svg',
  '/evidence/def-crystals.svg',
  '/evidence/air-line.svg',
  '/evidence/corroded-connector.svg',
  '/evidence/oil-seep.svg',
];
