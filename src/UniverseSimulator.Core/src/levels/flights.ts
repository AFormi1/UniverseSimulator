import type { FlightPlan } from '../engine/flight';

export async function loadFlights(): Promise<FlightPlan[]> {
  const { PROBES } = await import('./solar-system/data/probes');
  return PROBES.map(({ id, flight }) => ({ ...flight, levelId: 'solar-system', targetId: id }));
}
