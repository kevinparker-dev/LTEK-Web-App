/**
 * LTEK Diagnostics — inspection templates.
 *
 * These are the actual checklists a heavy-duty tech works through on Class 7/8
 * equipment: air brakes, slack adjusters, kingpins, fifth wheels, aftertreatment
 * and tandem-axle running gear. Templates that produce a compliance record are
 * the ones that generate a certificate the fleet has to keep on file.
 */

import type { InspectionTemplate } from '@/lib/types';

export const INSPECTION_TEMPLATES: InspectionTemplate[] = [
  /* ---------------------------------------------------------------- */
  /* DOT Annual — 49 CFR 396.17 / Appendix G                           */
  /* ---------------------------------------------------------------- */
  {
    id: 'tpl-dot-annual',
    type: 'dot_annual',
    name: 'DOT Annual Inspection (49 CFR 396.17)',
    appliesTo: ['tractor', 'straight_truck', 'trailer'],
    producesComplianceRecord: true,
    sections: [
      {
        id: 'sec-dot-brakes',
        name: 'Brake System',
        items: [
          {
            id: 'itm-dot-brk-lining-lf',
            label: 'Left Front (Steer) — brake lining / pad thickness',
            measurement: { unit: 'mm', min: 6 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-lining-rf',
            label: 'Right Front (Steer) — brake lining / pad thickness',
            measurement: { unit: 'mm', min: 6 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-lining-lr-fwd',
            label: 'Left Rear Drive, forward axle — brake lining thickness',
            measurement: { unit: 'mm', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-lining-rr-fwd',
            label: 'Right Rear Drive, forward axle — brake lining thickness',
            measurement: { unit: 'mm', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-lining-lr-rear',
            label: 'Left Rear Drive, rear axle — brake lining thickness',
            measurement: { unit: 'mm', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-lining-rr-rear',
            label: 'Right Rear Drive, rear axle — brake lining thickness',
            measurement: { unit: 'mm', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-drum-rotor',
            label: 'Brake drums / rotors — cracks, heat checking, scoring, wear limit',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-pushrod-steer',
            label: 'Steer axle pushrod stroke — both sides at 90–100 psi',
            measurement: { unit: 'in', max: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-pushrod-drive',
            label: 'Drive axle pushrod stroke — all tandem positions at 90–100 psi',
            measurement: { unit: 'in', max: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-slack-adjusters',
            label: 'Slack adjusters — automatic adjuster function, clevis pins, free play',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-chambers',
            label: 'Brake chambers / spring brakes — mounting, clamps, no audible leak',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-scam-bushings',
            label: 'S-cam shafts and bushings — radial play, camshaft seals',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-air-lines',
            label: 'Air lines and hoses — chafing, kinks, heat damage, secure routing',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-brk-air-build',
            label: 'Air compressor build-up — 85 to 100 psi within 45 seconds',
            measurement: { unit: 'psi', min: 90 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-brk-air-loss-static',
            label: 'Static air loss rate — engine off, brakes released',
            measurement: { unit: 'psi/min', max: 3 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-brk-parking',
            label: 'Parking / emergency brake holds unit on grade',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-brk-abs',
            label: 'ABS lamp function and wheel-speed sensor operation',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
      {
        id: 'sec-dot-coupling',
        name: 'Coupling Devices',
        items: [
          {
            id: 'itm-dot-cpl-fifth-wheel-mount',
            label: 'Fifth wheel mounting bolts, brackets and pivot — no cracks or missing fasteners',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-cpl-fifth-wheel-lock',
            label: 'Fifth wheel locking jaws engage fully, release handle operates freely',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-cpl-kingpin',
            label: 'Kingpin — wear, cracks, upper coupler plate condition',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-dot-exhaust',
        name: 'Exhaust System',
        items: [
          {
            id: 'itm-dot-exh-leaks',
            label: 'Exhaust system free of leaks forward of or below the cab',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-exh-mounting',
            label: 'Exhaust mounting, clamps, hangers and heat shields secure',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-exh-aftertreatment',
            label: 'DPF / SCR aftertreatment canister — mounting, clamps, no soot tracking',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-dot-fuel',
        name: 'Fuel System',
        items: [
          {
            id: 'itm-dot-fuel-tanks',
            label: 'Fuel tanks and straps secure, no leaks at seams or fittings',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-fuel-lines',
            label: 'Fuel lines and crossover — chafing, leaks, secure routing',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-fuel-def-tank',
            label: 'DEF tank, cap and lines — no leaks or crystallization',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-dot-lighting',
        name: 'Lighting Devices',
        items: [
          {
            id: 'itm-dot-lgt-headlamps',
            label: 'Headlamps — high and low beam, aim',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-lgt-turn-hazard',
            label: 'Turn signals and four-way hazards, front and rear',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-lgt-stop',
            label: 'Stop lamps operate on both service and trailer application',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-lgt-tail-clearance',
            label: 'Tail, clearance, identification and marker lamps',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
      {
        id: 'sec-dot-steering',
        name: 'Steering Mechanism',
        items: [
          {
            id: 'itm-dot-str-wheel-lash',
            label: 'Steering wheel lash within limit for wheel diameter',
            measurement: { unit: 'in', max: 2 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-str-drag-link',
            label: 'Pitman arm, drag link and tie rod ends — no looseness or torn boots',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-str-power-steering',
            label: 'Power steering pump, hoses and fluid level — no leaks',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-str-kingpins',
            label: 'Steer axle kingpins — vertical and horizontal play within spec',
            measurement: { unit: 'in', max: 0.125 },
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-dot-suspension',
        name: 'Suspension',
        items: [
          {
            id: 'itm-dot-sus-springs',
            label: 'Leaf springs / spring assemblies — no cracked or missing leaves',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-sus-u-bolts',
            label: 'U-bolts, spring hangers, shackles and pins secure',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-sus-airbags',
            label: 'Air ride bags — no chafing, leaks or separation',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-sus-torque-rods',
            label: 'Torque rods and bushings on both tandem axles',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-dot-frame',
        name: 'Frame',
        items: [
          {
            id: 'itm-dot-frm-rails',
            label: 'Frame rails and crossmembers — no cracks, bends or sagging',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-frm-cab-mounts',
            label: 'Cab mounts, air ride cab bags and hood mounting',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-dot-tires-wheels',
        name: 'Tires & Wheels',
        items: [
          {
            id: 'itm-dot-tir-tread-lf',
            label: 'Left Front (Steer) — tread depth',
            measurement: { unit: '/32 in', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-tir-tread-rf',
            label: 'Right Front (Steer) — tread depth',
            measurement: { unit: '/32 in', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-tir-tread-lr-fwd-outer',
            label: 'Left Rear Drive, forward axle — outer tire tread depth',
            measurement: { unit: '/32 in', min: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-tir-tread-lr-fwd-inner',
            label: 'Left Rear Drive, forward axle — inner tire tread depth',
            measurement: { unit: '/32 in', min: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-tir-tread-rr-fwd-outer',
            label: 'Right Rear Drive, forward axle — outer tire tread depth',
            measurement: { unit: '/32 in', min: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-tir-tread-rr-fwd-inner',
            label: 'Right Rear Drive, forward axle — inner tire tread depth',
            measurement: { unit: '/32 in', min: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-tir-tread-lr-rear-outer',
            label: 'Left Rear Drive, rear axle — outer tire tread depth',
            measurement: { unit: '/32 in', min: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-tir-tread-rr-rear-outer',
            label: 'Right Rear Drive, rear axle — outer tire tread depth',
            measurement: { unit: '/32 in', min: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-tir-sidewalls',
            label: 'Sidewalls — cuts, bulges, exposed cord, regrooving on steer',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-whl-rims',
            label: 'Rims and discs — cracks, elongated bolt holes, weld repairs',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-whl-fasteners',
            label: 'Wheel nuts and studs — none loose or missing, torque verified',
            measurement: { unit: 'ft-lb', min: 450, max: 500 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-whl-hub-seals',
            label: 'Hub oil level and wheel seals — no lube on backing plate or tire',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-dot-glass-mirrors',
        name: 'Windshield, Glass & Mirrors',
        items: [
          {
            id: 'itm-dot-gls-windshield',
            label: 'Windshield — no cracks or discoloration in the driver sweep area',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-dot-gls-wipers',
            label: 'Wiper blades, arms and washer function',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-gls-mirrors',
            label: 'West Coast and convex mirrors — mounted solid, glass intact',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
      {
        id: 'sec-dot-emergency',
        name: 'Emergency Equipment',
        items: [
          {
            id: 'itm-dot-emg-extinguisher',
            label: 'Fire extinguisher present, charged, securely mounted',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-emg-triangles',
            label: 'Warning devices — three reflective triangles present',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-dot-emg-seat-belts',
            label: 'Seat belts — webbing, latch and retractor function',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* BIT — California Biennial Inspection of Terminals                 */
  /* ---------------------------------------------------------------- */
  {
    id: 'tpl-bit',
    type: 'bit',
    name: 'BIT Inspection (CA Biennial Inspection of Terminals)',
    appliesTo: ['tractor', 'straight_truck'],
    producesComplianceRecord: true,
    sections: [
      {
        id: 'sec-bit-brakes',
        name: 'Brake System & Air Supply',
        items: [
          {
            id: 'itm-bit-brk-lining-steer',
            label: 'Steer axle brake lining thickness — both sides',
            measurement: { unit: 'mm', min: 6 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-brk-lining-drive',
            label: 'Drive tandem brake lining thickness — all four positions',
            measurement: { unit: 'mm', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-brk-pushrod',
            label: 'Pushrod stroke measured at each chamber, applied at 90–100 psi',
            measurement: { unit: 'in', max: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-brk-slack',
            label: 'Slack adjusters, clevis pins and S-cam bushing play',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-brk-air-build',
            label: 'Air pressure build-up time to governor cut-out',
            measurement: { unit: 'psi', min: 90 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-bit-brk-air-loss',
            label: 'Applied air loss rate held for one minute',
            measurement: { unit: 'psi/min', max: 3 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-bit-brk-lines',
            label: 'Air lines, hoses and fittings — no chafing or leaks',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-bit-steering-suspension',
        name: 'Steering, Suspension & Frame',
        items: [
          {
            id: 'itm-bit-str-kingpins',
            label: 'Kingpin play — both steer positions',
            measurement: { unit: 'in', max: 0.125 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-sus-springs-bags',
            label: 'Springs, air bags, hangers and U-bolts',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-frm-rails',
            label: 'Frame rails, crossmembers and cab mounts — no cracks',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-cpl-fifth-wheel',
            label: 'Fifth wheel, mounting and locking jaws',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-bit-tires-wheels',
        name: 'Tires, Wheels & Hubs',
        items: [
          {
            id: 'itm-bit-tir-steer-tread',
            label: 'Steer tire tread depth — left and right',
            measurement: { unit: '/32 in', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-tir-drive-tread',
            label: 'Drive tandem tread depth — all eight positions, inner and outer',
            measurement: { unit: '/32 in', min: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-tir-condition',
            label: 'Tire condition — cuts, bulges, exposed cord, mismatched duals',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-whl-rims-fasteners',
            label: 'Rims, studs and wheel nuts — cracks, looseness, missing hardware',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-whl-hub-seals',
            label: 'Wheel seals and hub lube level at every position',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-bit-emissions-driveline',
        name: 'Emissions & Driveline',
        items: [
          {
            id: 'itm-bit-exh-leaks',
            label: 'Exhaust system leaks and mounting, including aftertreatment canister',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-emi-def-system',
            label: 'DEF tank, dosing lines and pump — no leaks or crystallization',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-emi-opacity',
            label: 'Smoke opacity — snap-idle observation',
            measurement: { unit: '%', max: 5 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-drv-driveshaft',
            label: 'Driveshaft, u-joints, carrier bearing and center support',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-bit-lighting-cab',
        name: 'Lighting, Cab & Safety Equipment',
        items: [
          {
            id: 'itm-bit-lgt-all',
            label: 'All required lamps, reflectors and conspicuity marking',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-bit-cab-mirrors-glass',
            label: 'Mirrors, windshield, wipers and glass condition',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-bit-cab-seat-belts',
            label: 'Seat belts and driver seat mounting',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-bit-cab-emergency-kit',
            label: 'Fire extinguisher, triangles and spare fuses',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
      {
        id: 'sec-bit-records',
        name: 'Maintenance & Driver Records',
        items: [
          {
            id: 'itm-bit-rec-maint-file',
            label: 'Unit maintenance file complete for the preceding 18 months',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-bit-rec-pm-intervals',
            label: 'Scheduled PM performed at the carrier stated interval',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-bit-rec-dvir',
            label: 'Driver Vehicle Inspection Reports on file with defect sign-off',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-bit-rec-annual-cert',
            label: 'Current 49 CFR 396.17 annual inspection certificate on file',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-bit-rec-repair-orders',
            label: 'Repair orders show defects corrected before return to service',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-bit-rec-driver-quals',
            label: 'Driver qualification files and medical certificates current',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* 90-Day Inspection                                                 */
  /* ---------------------------------------------------------------- */
  {
    id: 'tpl-ninety-day',
    type: 'ninety_day',
    name: '90-Day Inspection',
    appliesTo: ['tractor', 'straight_truck', 'trailer'],
    producesComplianceRecord: true,
    sections: [
      {
        id: 'sec-90-brakes',
        name: 'Brakes & Air System',
        items: [
          {
            id: 'itm-90-brk-lining-steer',
            label: 'Steer axle brake lining thickness',
            measurement: { unit: 'mm', min: 6 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-brk-lining-drive',
            label: 'Drive tandem brake lining thickness — all positions',
            measurement: { unit: 'mm', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-brk-pushrod',
            label: 'Pushrod stroke at each brake chamber',
            measurement: { unit: 'in', max: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-brk-drums',
            label: 'Drums / rotors and brake hardware condition',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-brk-air-loss',
            label: 'Air loss rate with service brake applied',
            measurement: { unit: 'psi/min', max: 3 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-90-brk-air-build',
            label: 'Compressor build-up to governor cut-out',
            measurement: { unit: 'psi', min: 90 },
            requiresPhotoWhenFailed: false,
          },
        ],
      },
      {
        id: 'sec-90-tires-wheels',
        name: 'Tires, Wheels & Hubs',
        items: [
          {
            id: 'itm-90-tir-steer-tread',
            label: 'Steer tire tread depth — left and right',
            measurement: { unit: '/32 in', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-tir-drive-tread',
            label: 'Drive tandem tread depth — inner and outer, both axles',
            measurement: { unit: '/32 in', min: 2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-whl-fasteners',
            label: 'Wheel nuts, studs and rim condition',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-whl-seals',
            label: 'Hub oil level and wheel seal leakage',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-90-chassis',
        name: 'Chassis, Suspension & Coupling',
        items: [
          {
            id: 'itm-90-sus-springs-bags',
            label: 'Springs, air bags, hangers and shackles',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-sus-shocks-torque-rods',
            label: 'Shocks and torque rods on both tandem axles',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-str-linkage-kingpins',
            label: 'Steering linkage and kingpin play',
            measurement: { unit: 'in', max: 0.125 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-cpl-fifth-wheel',
            label: 'Fifth wheel jaws, mounting and slider lock pins',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-drv-driveline',
            label: 'Driveshaft, u-joints and carrier bearing',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-90-underhood',
        name: 'Under-Hood & Fluids',
        items: [
          {
            id: 'itm-90-eng-leaks',
            label: 'Engine oil, coolant and fuel leaks',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-eng-belts-hoses',
            label: 'Belts, tensioner and coolant hoses',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-eng-coolant-freeze',
            label: 'Coolant freeze point and SCA / nitrite level',
            measurement: { unit: '°F', max: -20 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-90-eng-battery-voltage',
            label: 'Battery bank resting voltage and terminal condition',
            measurement: { unit: 'V', min: 12.4 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-90-eng-def-level',
            label: 'DEF level, quality and lines free of crystallization',
            measurement: { unit: '%', min: 31.8, max: 33.2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-eng-fault-scan',
            label: 'ECM / ACM fault code scan — active and inactive codes recorded',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
      {
        id: 'sec-90-cab-lighting',
        name: 'Cab, Lighting & Safety',
        items: [
          {
            id: 'itm-90-lgt-all',
            label: 'All exterior lamps, markers and reflectors',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-90-cab-wipers-glass',
            label: 'Wipers, washer, glass and mirrors',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-90-cab-seat-belts',
            label: 'Seat belts and seat mounting',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-90-cab-parking-brake',
            label: 'Parking brake holds and low air warning operates',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* CARB Clean Truck Check                                            */
  /* ---------------------------------------------------------------- */
  {
    id: 'tpl-carb-ctc',
    type: 'carb_clean_truck_check',
    name: 'CARB Clean Truck Check',
    appliesTo: ['tractor', 'straight_truck'],
    producesComplianceRecord: true,
    sections: [
      {
        id: 'sec-ctc-obd',
        name: 'OBD Test & Readiness',
        items: [
          {
            id: 'itm-ctc-obd-connect',
            label: 'OBD link established on the J1939 9-pin connector',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-ctc-obd-readiness',
            label: 'Emissions readiness monitors complete — no unsupported or incomplete groups',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-ctc-obd-mil',
            label: 'Malfunction indicator lamp — bulb check and no commanded-on state',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-obd-vin-match',
            label: 'ECM broadcast VIN matches the unit and the CTC submission record',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
      {
        id: 'sec-ctc-dpf',
        name: 'DPF & Exhaust Condition',
        items: [
          {
            id: 'itm-ctc-dpf-soot-load',
            label: 'DPF soot load reported by the ECM',
            measurement: { unit: '%', max: 80 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-dpf-delta-p',
            label: 'DPF differential pressure at rated idle within spec',
            measurement: { unit: 'inH2O', max: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-dpf-substrate',
            label: 'DPF substrate face — no cracking, melting or ash plugging',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-dpf-tamper',
            label: 'Aftertreatment tamper check — DPF, DOC and SCR present and unmodified',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-dpf-opacity',
            label: 'Smoke opacity — SAE J1667 snap acceleration test',
            measurement: { unit: '%', max: 5 },
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-ctc-scr-def',
        name: 'SCR & DEF System',
        items: [
          {
            id: 'itm-ctc-def-quality',
            label: 'DEF concentration measured by refractometer',
            measurement: { unit: '%', min: 31.8, max: 33.2 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-def-level-tank',
            label: 'DEF tank level, header and level sensor operation',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-def-pump-pressure',
            label: 'DEF pump build pressure during priming',
            measurement: { unit: 'psi', min: 100 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-def-doser',
            label: 'DEF dosing injector spray pattern and no crystallization at the decomposition tube',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-scr-efficiency',
            label: 'SCR NOx conversion efficiency after warm-up',
            measurement: { unit: '%', min: 85 },
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-ctc-sensors-calibration',
        name: 'NOx Sensors & ECM Calibration',
        items: [
          {
            id: 'itm-ctc-nox-inlet',
            label: 'Aftertreatment inlet NOx sensor — heater status and plausible ppm reading',
            measurement: { unit: 'ppm', max: 1500 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-nox-outlet',
            label: 'Aftertreatment outlet NOx sensor — heater status and plausible ppm reading',
            measurement: { unit: 'ppm', max: 200 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-ctc-cal-emissions',
            label: 'ECM emissions calibration at the latest CARB-approved level',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-ctc-cal-recalls',
            label: 'Open emissions recalls or field service campaigns verified closed',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  /* PM Multipoint Service Inspection                                  */
  /* ---------------------------------------------------------------- */
  {
    id: 'tpl-pm-multipoint',
    type: 'pm_multipoint',
    name: 'PM Multipoint Service Inspection',
    appliesTo: ['tractor', 'straight_truck', 'trailer'],
    producesComplianceRecord: false,
    sections: [
      {
        id: 'sec-pm-oil-filters',
        name: 'Oil & Filters',
        items: [
          {
            id: 'itm-pm-oil-drain-fill',
            label: 'Engine oil drained and refilled to spec grade and capacity',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-oil-filter',
            label: 'Engine oil filter(s) replaced, old filter cut and inspected for debris',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-fuel-filters',
            label: 'Primary and secondary fuel filters replaced, system primed',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-water-separator',
            label: 'Fuel / water separator drained, water in fuel sensor checked',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
      {
        id: 'sec-pm-fluids',
        name: 'Fluids & Leak Check',
        items: [
          {
            id: 'itm-pm-fld-coolant-level',
            label: 'Coolant level, surge tank cap and no visible leaks',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-fld-coolant-freeze',
            label: 'Coolant freeze point',
            measurement: { unit: '°F', max: -20 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-fld-transmission',
            label: 'Transmission fluid level and condition, no leaks at seals or cooler lines',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-fld-differentials',
            label: 'Forward and rear differential lube level, magnetic plug inspected',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-fld-def',
            label: 'DEF level topped and concentration verified',
            measurement: { unit: '%', min: 31.8, max: 33.2 },
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-pm-belts-cooling',
        name: 'Belts & Cooling System',
        items: [
          {
            id: 'itm-pm-blt-serpentine',
            label: 'Serpentine belt — cracking, glazing, rib wear',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-cool-hoses',
            label: 'Radiator and heater hoses — soft spots, swelling, clamp condition',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-cool-radiator',
            label: 'Radiator, CAC and A/C condenser fins cleaned and straight',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-cool-fan-clutch',
            label: 'Fan clutch engagement, fan blade and shroud condition',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-pm-charging',
        name: 'Charging & Electrical',
        items: [
          {
            id: 'itm-pm-elc-battery-voltage',
            label: 'Battery bank resting voltage',
            measurement: { unit: 'V', min: 12.4 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-elc-load-test',
            label: 'Battery load test — each battery passes individually',
            measurement: { unit: 'CCA', min: 750 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-elc-charging-output',
            label: 'Alternator charging output at 1200 rpm with load',
            measurement: { unit: 'V', min: 13.8, max: 14.6 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-elc-terminals',
            label: 'Battery terminals, cables and hold-downs cleaned and tight',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-elc-lamps',
            label: 'All exterior lamps, markers and trailer cord function',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
      {
        id: 'sec-pm-air-intake-exhaust',
        name: 'Air Intake & Aftertreatment',
        items: [
          {
            id: 'itm-pm-air-cleaner',
            label: 'Air cleaner element restriction and housing seal',
            measurement: { unit: 'inH2O', max: 25 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-air-intake-piping',
            label: 'Charge air piping, boots and clamps — no boost leaks',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-air-turbo',
            label: 'Turbocharger shaft play, VGT actuator travel, no oil in the compressor housing',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-atd-soot-load',
            label: 'DPF soot load read from the ECM',
            measurement: { unit: '%', max: 80 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-atd-exhaust-leaks',
            label: 'Exhaust and aftertreatment clamps, gaskets and mounting',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-pm-air-system',
        name: 'Air System & Brakes',
        items: [
          {
            id: 'itm-pm-airsys-build',
            label: 'Compressor build-up to governor cut-out',
            measurement: { unit: 'psi', min: 90 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-airsys-loss',
            label: 'Air loss rate, engine off with brakes applied',
            measurement: { unit: 'psi/min', max: 3 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-airsys-dryer',
            label: 'Air dryer purge valve function, desiccant cartridge service interval',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-brk-lining-steer',
            label: 'Steer axle brake lining thickness',
            measurement: { unit: 'mm', min: 6 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-brk-lining-drive',
            label: 'Drive tandem brake lining thickness — all positions',
            measurement: { unit: 'mm', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-brk-pushrod',
            label: 'Pushrod stroke at each chamber',
            measurement: { unit: 'in', max: 2 },
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-pm-chassis-lube',
        name: 'Chassis Lubrication & Running Gear',
        items: [
          {
            id: 'itm-pm-lub-chassis-fittings',
            label: 'All chassis grease fittings serviced — steering, spring pins, shackles',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-lub-slack-adjusters',
            label: 'Slack adjusters and S-cam tubes greased, adjuster function verified',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-lub-fifth-wheel',
            label: 'Fifth wheel plate greased, jaws and pivot lubricated',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-run-tires-tread',
            label: 'Tread depth recorded at every wheel position, steer axle lowest reading',
            measurement: { unit: '/32 in', min: 4 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-run-wheel-torque',
            label: 'Wheel nut torque verified at all positions',
            measurement: { unit: 'ft-lb', min: 450, max: 500 },
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-run-hub-seals',
            label: 'Hub lube levels and wheel seals inspected',
            requiresPhotoWhenFailed: true,
          },
        ],
      },
      {
        id: 'sec-pm-cab-road-test',
        name: 'Cab & Road Test',
        items: [
          {
            id: 'itm-pm-cab-hvac',
            label: 'HVAC output, A/C vent temperature and cabin filter',
            measurement: { unit: '°F', max: 45 },
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-cab-fault-scan',
            label: 'Full multiplex fault scan — ECM, ACM, TCM, BHM recorded',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-cab-road-test',
            label: 'Road test — shifting, engine brake, ABS lamp, no abnormal noise or vibration',
            requiresPhotoWhenFailed: false,
          },
          {
            id: 'itm-pm-cab-post-leak',
            label: 'Post-service leak check on lift with engine at operating temperature',
            requiresPhotoWhenFailed: true,
          },
          {
            id: 'itm-pm-cab-pm-sticker',
            label: 'PM sticker updated with date, odometer and next service interval',
            requiresPhotoWhenFailed: false,
          },
        ],
      },
    ],
  },
];
