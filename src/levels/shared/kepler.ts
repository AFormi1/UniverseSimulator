const ITERATIONS = 30;
// from here on the mean anomaly is a bad first guess
export const HIGH_ECCENTRICITY = 0.8;

export interface OrbitPlanePosition {
  // towards the closest point of the orbit
  readonly x: number;
  // a quarter of the way further
  readonly y: number;
}

// position on an elliptic orbit around the origin, in units of its semi-major axis
export function orbitPlanePosition(eccentricity: number, meanAnomaly: number): OrbitPlanePosition {
  const anomaly = Math.atan2(Math.sin(meanAnomaly), Math.cos(meanAnomaly));
  let eccentricAnomaly = eccentricity > HIGH_ECCENTRICITY ? Math.PI * Math.sign(anomaly || 1) : anomaly;
  for (let i = 0; i < ITERATIONS; i++) {
    eccentricAnomaly -=
      (eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - anomaly) /
      (1 - eccentricity * Math.cos(eccentricAnomaly));
  }
  return {
    x: Math.cos(eccentricAnomaly) - eccentricity,
    y: Math.sqrt(1 - eccentricity * eccentricity) * Math.sin(eccentricAnomaly),
  };
}
