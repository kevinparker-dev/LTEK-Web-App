/**
 * LTEK Diagnostics — J1939 fault code reference catalog.
 *
 * SPN/FMI pairs a heavy-duty shop actually pulls off Cummins X15, Detroit DD15,
 * PACCAR MX-13 and Volvo D13 equipment. Each entry carries the plain-shop root
 * cause and the repair LTEK normally sells against it, so an estimate line can
 * be pre-filled the moment a code is scanned in.
 *
 * FMI conventions used throughout:
 *  0 above normal (most severe) · 1 below normal (most severe) · 2 erratic
 *  3 voltage above normal · 4 voltage below normal · 5 current below normal
 *  7 mechanical system not responding · 11 root cause unknown
 *  16 above normal (moderate) · 18 below normal (moderate)
 *  19 received network data in error · 20 data drifted high · 31 condition exists
 */

import type { FaultSeverity } from '@/lib/types';

export interface FaultCodeCatalogEntry {
  spn: number;
  fmi: number;
  description: string;
  source: 'ECM' | 'ACM' | 'TCM' | 'BHM' | 'CGW';
  severity: FaultSeverity;
  system:
    | 'aftertreatment'
    | 'engine'
    | 'fuel'
    | 'electrical'
    | 'transmission'
    | 'emissions'
    | 'cooling'
    | 'air_intake';
  /** What this usually turns out to be, in plain shop language. */
  typicalRootCause: string;
  /** Typical repair, used to pre-fill estimate line descriptions. */
  typicalRepair: string;
}

export const FAULT_CODE_CATALOG: FaultCodeCatalogEntry[] = [
  /* ---------------- Aftertreatment: DPF ---------------- */
  {
    spn: 3251,
    fmi: 0,
    description:
      'Aftertreatment 1 Diesel Particulate Filter Differential Pressure — Data Valid But Above Normal Operating Range (Most Severe Level)',
    source: 'ACM',
    severity: 'critical',
    system: 'aftertreatment',
    typicalRootCause:
      'DPF is plugged with ash or soot from long idle time and missed regens, or the delta-P lines are packed with soot.',
    typicalRepair:
      'Remove DPF for bake and pressure-wash cleaning, clear and inspect delta-P lines, verify regen completes on the road test.',
  },
  {
    spn: 3251,
    fmi: 2,
    description:
      'Aftertreatment 1 Diesel Particulate Filter Differential Pressure — Data Erratic, Intermittent or Incorrect',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'Cracked, kinked or soot-blocked delta-P sensor tubes, or a failing differential pressure sensor.',
    typicalRepair:
      'Replace aftertreatment differential pressure sensor and both pressure tubes, then verify readings at idle and under load.',
  },
  {
    spn: 3719,
    fmi: 16,
    description:
      'Aftertreatment 1 Diesel Particulate Filter Soot Load — Data Valid But Above Normal Operating Range (Moderate Severity)',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'Duty cycle never gets hot enough to regen, or the operator keeps inhibiting parked regens.',
    typicalRepair:
      'Perform forced stationary regen, review regen history and driver habits, road test to confirm soot load drops.',
  },
  {
    spn: 3719,
    fmi: 0,
    description:
      'Aftertreatment 1 Diesel Particulate Filter Soot Load — Data Valid But Above Normal Operating Range (Most Severe Level)',
    source: 'ACM',
    severity: 'critical',
    system: 'aftertreatment',
    typicalRootCause:
      'Soot load past the point of a safe regen, usually after ignored warnings; engine goes into a hard derate.',
    typicalRepair:
      'Remove and clean or replace the DPF, correct the underlying regen fault, then reset soot load and ash accumulator.',
  },
  {
    spn: 3556,
    fmi: 11,
    description:
      'Aftertreatment 1 Hydrocarbon Doser — Root Cause Not Known',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'Carbon-plugged doser nozzle or a restricted doser fuel line, so regen never reaches light-off temperature.',
    typicalRepair:
      'Remove, clean or replace the hydrocarbon doser injector, clean the doser fuel line and screen, run a doser performance test.',
  },

  /* ---------------- Aftertreatment: DEF / SCR ---------------- */
  {
    spn: 3364,
    fmi: 1,
    description:
      'Aftertreatment 1 Diesel Exhaust Fluid Quality — Data Valid But Below Normal Operating Range (Most Severe Level)',
    source: 'ACM',
    severity: 'critical',
    system: 'aftertreatment',
    typicalRootCause:
      'Contaminated or diluted DEF — water, diesel or washer fluid in the tank, or DEF that has aged out in the heat.',
    typicalRepair:
      'Drain and flush the DEF tank, replace the DEF filter and header screen, refill with fresh fluid and verify 32.5% concentration.',
  },
  {
    spn: 3364,
    fmi: 18,
    description:
      'Aftertreatment 1 Diesel Exhaust Fluid Concentration — Data Valid But Below Normal Operating Range (Moderate Severity)',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'DEF concentration below 31.8%, usually water added to the tank or a failing DEF quality sensor.',
    typicalRepair:
      'Refractometer test the fluid, drain and refill with correct DEF, replace the DEF quality sensor if concentration checks good.',
  },
  {
    spn: 4364,
    fmi: 18,
    description:
      'Aftertreatment 1 SCR Conversion Efficiency — Data Valid But Below Normal Operating Range (Moderate Severity)',
    source: 'ACM',
    severity: 'critical',
    system: 'aftertreatment',
    typicalRootCause:
      'SCR catalyst is not converting NOx — bad DEF, an under-dosing doser, an exhaust leak ahead of the SCR, or a drifted outlet NOx sensor.',
    typicalRepair:
      'Verify DEF quality, perform SCR efficiency and dosing tests, repair exhaust leaks, replace outlet NOx sensor or SCR catalyst as diagnosis indicates.',
  },
  {
    spn: 4094,
    fmi: 18,
    description:
      'Aftertreatment 1 NOx Conversion Efficiency — Engine Torque Derate, Data Below Normal Operating Range (Moderate Severity)',
    source: 'ACM',
    severity: 'critical',
    system: 'aftertreatment',
    typicalRootCause:
      'Follow-on derate after an unresolved SCR or DEF fault; the ECM is stepping engine torque down on a timer.',
    typicalRepair:
      'Correct the underlying SCR/DEF fault, clear inducement counters, road test to confirm the derate lifts and efficiency stays in range.',
  },
  {
    spn: 5394,
    fmi: 7,
    description:
      'Aftertreatment 1 Diesel Exhaust Fluid Dosing Valve — Mechanical System Not Responding or Out of Adjustment',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'DEF injector crystallized shut, so commanded dosing quantity is never delivered into the decomposition tube.',
    typicalRepair:
      'Replace the DEF dosing injector and gasket, clean crystallization from the decomposition tube, run a dosing quantity test.',
  },
  {
    spn: 4334,
    fmi: 18,
    description:
      'Aftertreatment 1 Diesel Exhaust Fluid Dosing Absolute Pressure — Data Valid But Below Normal Operating Range (Moderate Severity)',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'DEF pump cannot build pressure — plugged DEF filter, a weak pump, or air drawn in through a cracked suction line.',
    typicalRepair:
      'Replace DEF filter, pressure test the DEF supply module, replace the DEF pump or supply line as required.',
  },
  {
    spn: 1761,
    fmi: 1,
    description:
      'Aftertreatment 1 Diesel Exhaust Fluid Tank Level — Data Valid But Below Normal Operating Range (Most Severe Level)',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'DEF tank actually low, or the level sender float in the header has stuck or failed.',
    typicalRepair:
      'Fill the DEF tank and verify gauge sweep; replace the DEF header level sensor if the reading does not follow actual level.',
  },

  /* ---------------- Aftertreatment: NOx sensors ---------------- */
  {
    spn: 3216,
    fmi: 20,
    description:
      'Aftertreatment 1 Intake NOx Sensor — Data Drifted High',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'Inlet NOx sensor element contaminated or drifted, so the ACM sees an implausible upstream NOx value.',
    typicalRepair:
      'Replace the aftertreatment inlet NOx sensor and module, verify both sensors agree at key-on before dosing begins.',
  },
  {
    spn: 3216,
    fmi: 4,
    description:
      'Aftertreatment 1 Intake NOx Sensor Circuit — Voltage Below Normal or Shorted Low',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'Chafed or water-intruded inlet NOx sensor harness, or a failed sensor control module.',
    typicalRepair:
      'Repair the NOx sensor harness and connector seal, replace the inlet NOx sensor assembly if the circuit checks good.',
  },
  {
    spn: 3226,
    fmi: 20,
    description:
      'Aftertreatment 1 Outlet NOx Sensor — Data Drifted High',
    source: 'ACM',
    severity: 'warning',
    system: 'aftertreatment',
    typicalRootCause:
      'Outlet NOx sensor reading high after the SCR — either a genuinely poor-converting catalyst or a drifted sensor.',
    typicalRepair:
      'Compare inlet and outlet sensors at key-on, replace the outlet NOx sensor, retest SCR conversion efficiency.',
  },

  /* ---------------- Emissions: EGR ---------------- */
  {
    spn: 411,
    fmi: 2,
    description:
      'EGR Differential Pressure — Data Erratic, Intermittent or Incorrect',
    source: 'ECM',
    severity: 'warning',
    system: 'emissions',
    typicalRootCause:
      'Soot-plugged EGR delta-P tubes or a carboned-up venturi, so measured EGR flow does not track commanded flow.',
    typicalRepair:
      'Clean or replace the EGR differential pressure lines and venturi, replace the delta-P sensor, verify flow under load.',
  },
  {
    spn: 412,
    fmi: 3,
    description:
      'EGR Temperature Sensor Circuit — Voltage Above Normal or Shorted High',
    source: 'ECM',
    severity: 'warning',
    system: 'emissions',
    typicalRootCause:
      'Open EGR temperature circuit, usually a broken sensor pigtail baked by exhaust heat.',
    typicalRepair: 'Replace the EGR temperature sensor and pigtail, verify the reading tracks coolant at cold start.',
  },
  {
    spn: 412,
    fmi: 0,
    description:
      'EGR Temperature — Data Valid But Above Normal Operating Range (Most Severe Level)',
    source: 'ECM',
    severity: 'critical',
    system: 'emissions',
    typicalRootCause:
      'EGR cooler plugged or leaking internally, or coolant flow through the cooler is restricted.',
    typicalRepair:
      'Pressure test and replace the EGR cooler, flush the cooling system, verify EGR temperature drop across the cooler.',
  },
  {
    spn: 2791,
    fmi: 7,
    description:
      'EGR Valve Control — Mechanical System Not Responding or Out of Adjustment',
    source: 'ECM',
    severity: 'warning',
    system: 'emissions',
    typicalRootCause:
      'EGR valve stuck with carbon so the actuator cannot reach commanded position.',
    typicalRepair:
      'Remove and clean or replace the EGR valve and actuator, calibrate the valve, verify full travel with the service tool.',
  },

  /* ---------------- Air intake / boost ---------------- */
  {
    spn: 102,
    fmi: 16,
    description:
      'Engine Intake Manifold 1 Pressure — Data Valid But Above Normal Operating Range (Moderate Severity)',
    source: 'ECM',
    severity: 'warning',
    system: 'air_intake',
    typicalRootCause:
      'Boost higher than commanded — usually a VGT actuator stuck closed or a restricted turbine nozzle.',
    typicalRepair:
      'Clean or replace the VGT actuator and turbine housing, calibrate the actuator, verify boost tracks command under load.',
  },
  {
    spn: 102,
    fmi: 18,
    description:
      'Engine Intake Manifold 1 Pressure — Data Valid But Below Normal Operating Range (Moderate Severity)',
    source: 'ECM',
    severity: 'warning',
    system: 'air_intake',
    typicalRootCause:
      'Boost leak at a charge air cooler boot or clamp, a cracked CAC, or a turbo losing efficiency.',
    typicalRepair:
      'Pressure test the charge air system, replace failed boots, clamps or the charge air cooler, retest boost under load.',
  },
  {
    spn: 105,
    fmi: 0,
    description:
      'Engine Intake Manifold 1 Temperature — Data Valid But Above Normal Operating Range (Most Severe Level)',
    source: 'ECM',
    severity: 'critical',
    system: 'air_intake',
    typicalRootCause:
      'Charge air cooler plugged externally with bugs and road debris, or fan clutch not engaging.',
    typicalRepair:
      'Clean the CAC and radiator core, service or replace the fan clutch, verify intake temperature drop on the road test.',
  },
  {
    spn: 107,
    fmi: 0,
    description:
      'Engine Air Filter 1 Differential Pressure — Data Valid But Above Normal Operating Range (Most Severe Level)',
    source: 'ECM',
    severity: 'warning',
    system: 'air_intake',
    typicalRootCause: 'Intake restriction — plugged air cleaner element or a collapsed intake hose.',
    typicalRepair: 'Replace the air cleaner element, inspect the intake tract and housing seal for restriction.',
  },
  {
    spn: 641,
    fmi: 7,
    description:
      'Variable Geometry Turbocharger Actuator — Mechanical System Not Responding or Out of Adjustment',
    source: 'ECM',
    severity: 'critical',
    system: 'air_intake',
    typicalRootCause:
      'VGT vanes carboned or the actuator gear train has failed, so the turbo will not hold commanded position.',
    typicalRepair:
      'Replace the VGT actuator or turbocharger assembly, calibrate the actuator, verify sweep with the service tool.',
  },

  /* ---------------- Fuel ---------------- */
  {
    spn: 157,
    fmi: 18,
    description:
      'Engine Injector Metering Rail 1 Pressure — Data Valid But Below Normal Operating Range (Moderate Severity)',
    source: 'ECM',
    severity: 'critical',
    system: 'fuel',
    typicalRootCause:
      'Rail cannot hold pressure — restricted fuel filters, air in the supply, a weak high-pressure pump or injector leak-by.',
    typicalRepair:
      'Replace fuel filters, perform a fuel return / leak-by test, replace the high pressure pump or injectors as diagnosis indicates.',
  },
  {
    spn: 157,
    fmi: 16,
    description:
      'Engine Injector Metering Rail 1 Pressure — Data Valid But Above Normal Operating Range (Moderate Severity)',
    source: 'ECM',
    severity: 'warning',
    system: 'fuel',
    typicalRootCause:
      'Rail pressure overshooting command, typically a sticking fuel rail pressure relief valve or a failing metering actuator.',
    typicalRepair:
      'Replace the fuel rail pressure relief valve and metering actuator, verify rail pressure tracks command at idle and under load.',
  },
  {
    spn: 94,
    fmi: 18,
    description:
      'Engine Fuel Delivery Pressure — Data Valid But Below Normal Operating Range (Moderate Severity)',
    source: 'ECM',
    severity: 'warning',
    system: 'fuel',
    typicalRootCause:
      'Plugged primary filter, a weak lift pump, or air drawn in through the suction side of the fuel system.',
    typicalRepair:
      'Replace primary and secondary fuel filters, test lift pump output, repair suction-side air leaks.',
  },
  {
    spn: 97,
    fmi: 15,
    description:
      'Water In Fuel Indicator — Data Valid But Above Normal Operating Range (Least Severe Level)',
    source: 'ECM',
    severity: 'info',
    system: 'fuel',
    typicalRootCause: 'Water collected in the fuel/water separator bowl, or a failed WIF sensor.',
    typicalRepair: 'Drain the water separator, replace the fuel filter, replace the WIF sensor if the fault stays active.',
  },
  {
    spn: 651,
    fmi: 5,
    description:
      'Engine Injector Cylinder 1 Circuit — Current Below Normal or Open Circuit',
    source: 'ECM',
    severity: 'critical',
    system: 'fuel',
    typicalRootCause:
      'Open injector solenoid or a loose valve-cover pass-through connection on cylinder 1.',
    typicalRepair:
      'Torque or replace the injector harness under the valve cover, replace the cylinder 1 injector if the coil is open.',
  },
  {
    spn: 1347,
    fmi: 7,
    description:
      'Engine Fuel Pump Pressurizing Assembly 1 — Mechanical System Not Responding or Out of Adjustment',
    source: 'ECM',
    severity: 'critical',
    system: 'fuel',
    typicalRootCause:
      'High-pressure fuel pump or its metering actuator cannot deliver commanded rail pressure, often after fuel contamination.',
    typicalRepair:
      'Replace the high pressure fuel pump and metering actuator, flush the fuel system, replace filters.',
  },

  /* ---------------- Engine mechanical ---------------- */
  {
    spn: 100,
    fmi: 1,
    description:
      'Engine Oil Pressure — Data Valid But Below Normal Operating Range (Most Severe Level)',
    source: 'ECM',
    severity: 'critical',
    system: 'engine',
    typicalRootCause:
      'Genuinely low oil pressure from low level, a diluted or wrong-grade oil, a plugged filter, or bearing wear — sometimes just a failed sensor.',
    typicalRepair:
      'Verify with a mechanical gauge, change oil and filters, replace the oil pressure sensor; if pressure is truly low, tear down for bearing and pump inspection.',
  },
  {
    spn: 100,
    fmi: 3,
    description:
      'Engine Oil Pressure Sensor Circuit — Voltage Above Normal or Shorted High',
    source: 'ECM',
    severity: 'warning',
    system: 'engine',
    typicalRootCause: 'Open oil pressure sensor circuit or a corroded connector on the block.',
    typicalRepair: 'Replace the engine oil pressure sensor and repair the connector, verify against a mechanical gauge.',
  },
  {
    spn: 98,
    fmi: 1,
    description:
      'Engine Oil Level — Data Valid But Below Normal Operating Range (Most Severe Level)',
    source: 'ECM',
    severity: 'critical',
    system: 'engine',
    typicalRootCause: 'Oil consumption or an external leak has dropped the level below the sender threshold.',
    typicalRepair: 'Top off oil, locate and repair the leak, verify level sensor operation and log consumption.',
  },
  {
    spn: 636,
    fmi: 2,
    description:
      'Engine Position Sensor (Camshaft) — Data Erratic, Intermittent or Incorrect',
    source: 'ECM',
    severity: 'warning',
    system: 'engine',
    typicalRootCause:
      'Camshaft position sensor air gap, metal debris on the tip, or a chafed sensor harness — often a hard-start complaint.',
    typicalRepair: 'Replace the camshaft position sensor and repair the harness, verify sync with the crank signal.',
  },
  {
    spn: 637,
    fmi: 2,
    description:
      'Engine Timing Sensor (Crankshaft) — Data Erratic, Intermittent or Incorrect',
    source: 'ECM',
    severity: 'critical',
    system: 'engine',
    typicalRootCause:
      'Failing crankshaft position sensor or a damaged tone ring, showing up as an intermittent stall.',
    typicalRepair: 'Replace the crankshaft position sensor, inspect the tone ring, verify sync at cranking speed.',
  },
  {
    spn: 1127,
    fmi: 18,
    description:
      'Turbocharger 1 Boost Pressure — Data Valid But Below Normal Operating Range (Moderate Severity)',
    source: 'ECM',
    severity: 'warning',
    system: 'engine',
    typicalRootCause:
      'Low boost from a charge air leak, a restricted intake, or a turbo with excessive shaft play.',
    typicalRepair:
      'Pressure test the charge air system, inspect turbo shaft play and VGT travel, replace the turbocharger if out of spec.',
  },

  /* ---------------- Cooling ---------------- */
  {
    spn: 110,
    fmi: 0,
    description:
      'Engine Coolant Temperature — Data Valid But Above Normal Operating Range (Most Severe Level)',
    source: 'ECM',
    severity: 'critical',
    system: 'cooling',
    typicalRootCause:
      'Overheating from a plugged radiator, a fan clutch that will not lock up, a stuck thermostat, or a failing water pump.',
    typicalRepair:
      'Pressure test the cooling system, clean the radiator core, replace the thermostat and fan clutch or water pump as diagnosis indicates.',
  },
  {
    spn: 111,
    fmi: 1,
    description:
      'Engine Coolant Level — Data Valid But Below Normal Operating Range (Most Severe Level)',
    source: 'ECM',
    severity: 'critical',
    system: 'cooling',
    typicalRootCause:
      'Coolant loss from a hose, water pump weep, EGR cooler, or a leaking surge tank; sometimes just a fouled level probe.',
    typicalRepair:
      'Pressure test the cooling system to locate the leak, repair it, refill and bleed, clean or replace the coolant level sensor.',
  },

  /* ---------------- Electrical / network ---------------- */
  {
    spn: 168,
    fmi: 18,
    description:
      'Battery Potential / Power Input 1 — Data Valid But Below Normal Operating Range (Moderate Severity)',
    source: 'ECM',
    severity: 'warning',
    system: 'electrical',
    typicalRootCause:
      'Weak batteries, corroded terminals or cable ends, or an alternator not carrying the load.',
    typicalRepair:
      'Load test each battery, clean and torque all cable ends, replace batteries or the alternator based on the charging test.',
  },
  {
    spn: 168,
    fmi: 3,
    description:
      'Battery Potential / Power Input 1 — Voltage Above Normal or Shorted High',
    source: 'ECM',
    severity: 'warning',
    system: 'electrical',
    typicalRootCause: 'Overcharging from a failed alternator regulator, which cooks batteries and lamps.',
    typicalRepair: 'Replace the alternator, verify charging voltage stays between 13.8 and 14.6 V under load.',
  },
  {
    spn: 639,
    fmi: 2,
    description:
      'J1939 Network 1 — Data Erratic, Intermittent or Incorrect (Datalink Error)',
    source: 'CGW',
    severity: 'warning',
    system: 'electrical',
    typicalRootCause:
      'Datalink problem — missing or failed terminating resistor, a chafed CAN pair, or a module dragging the bus down.',
    typicalRepair:
      'Measure bus resistance at the diagnostic connector, replace the failed terminating resistor, repair the CAN harness and re-check for lost modules.',
  },
  {
    spn: 639,
    fmi: 19,
    description:
      'J1939 Network 1 — Received Network Data In Error',
    source: 'CGW',
    severity: 'warning',
    system: 'electrical',
    typicalRootCause:
      'A module has dropped off the bus or is broadcasting corrupt data, often after an aftermarket telematics install.',
    typicalRepair:
      'Identify the missing controller, inspect its power, ground and CAN legs, remove or repair the offending aftermarket device.',
  },
  {
    spn: 84,
    fmi: 19,
    description:
      'Wheel-Based Vehicle Speed — Received Network Data In Error',
    source: 'ECM',
    severity: 'warning',
    system: 'electrical',
    typicalRootCause:
      'Speed signal lost or implausible on the datalink — a failed tailshaft speed sensor, an ABS module fault, or a wiring issue.',
    typicalRepair:
      'Test the vehicle speed sensor and its harness, repair or replace it, verify speed broadcast on the datalink during a road test.',
  },
  {
    spn: 91,
    fmi: 3,
    description:
      'Accelerator Pedal Position 1 Sensor Circuit — Voltage Above Normal or Shorted High',
    source: 'ECM',
    severity: 'critical',
    system: 'electrical',
    typicalRootCause:
      'Shorted or open accelerator pedal position sensor, or a chafed pedal harness under the floor.',
    typicalRepair: 'Replace the accelerator pedal assembly, repair the harness, verify 0–100% sweep with the service tool.',
  },
  {
    spn: 91,
    fmi: 4,
    description:
      'Accelerator Pedal Position 1 Sensor Circuit — Voltage Below Normal or Shorted Low',
    source: 'ECM',
    severity: 'critical',
    system: 'electrical',
    typicalRootCause:
      'Signal wire shorted to ground at the pedal connector, leaving the engine stuck at idle.',
    typicalRepair: 'Repair the shorted pedal circuit or replace the pedal assembly, then verify smooth sweep.',
  },
  {
    spn: 3597,
    fmi: 4,
    description:
      'ECU Power Output Supply Voltage 1 — Voltage Below Normal or Shorted Low',
    source: 'ECM',
    severity: 'warning',
    system: 'electrical',
    typicalRootCause:
      'Sensor supply pulled down by a shorted sensor or a chafed 5-volt reference in the engine harness.',
    typicalRepair:
      'Unplug sensors one at a time to find the short, repair the 5 V reference harness, replace the shorted sensor.',
  },

  /* ---------------- Transmission ---------------- */
  {
    spn: 177,
    fmi: 0,
    description:
      'Transmission Oil Temperature — Data Valid But Above Normal Operating Range (Most Severe Level)',
    source: 'TCM',
    severity: 'critical',
    system: 'transmission',
    typicalRootCause:
      'Overheating from low fluid, a plugged transmission cooler, or heavy clutch slip in an automated manual.',
    typicalRepair:
      'Service transmission fluid and filters, flush or replace the cooler, inspect clutch wear and actuator calibration.',
  },
  {
    spn: 191,
    fmi: 2,
    description:
      'Transmission Output Shaft Speed — Data Erratic, Intermittent or Incorrect',
    source: 'TCM',
    severity: 'warning',
    system: 'transmission',
    typicalRootCause:
      'Failing output shaft speed sensor or debris on the tone ring, showing as harsh or missed shifts.',
    typicalRepair: 'Replace the output shaft speed sensor, inspect the tone ring, road test through the full shift range.',
  },
  {
    spn: 788,
    fmi: 7,
    description:
      'Clutch Actuator — Mechanical System Not Responding or Out of Adjustment',
    source: 'TCM',
    severity: 'critical',
    system: 'transmission',
    typicalRootCause:
      'Automated manual clutch worn past adjustment range, or a failed clutch actuator on an AMT.',
    typicalRepair:
      'Replace the clutch pack or actuator as measured, perform clutch calibration and adaptive relearn, road test.',
  },
  {
    spn: 524,
    fmi: 31,
    description:
      'Transmission Selected Gear — Condition Exists (Gear Not Attained)',
    source: 'TCM',
    severity: 'warning',
    system: 'transmission',
    typicalRootCause:
      'Shift attempt aborted — low air supply to the transmission, a failed shift solenoid, or a worn rail.',
    typicalRepair:
      'Check transmission air supply pressure, replace the failed shift solenoid or rail, recalibrate and road test.',
  },
];
