export const DEG_TO_RAD = Math.PI / 180;
export const DAY_MS = 864e5;

export const mix = (from: number, to: number, amount: number): number => from + (to - from) * amount;

// sum of four uniform numbers, centred on zero
export const gaussianRandom = (): number => Math.random() + Math.random() + Math.random() + Math.random() - 2;
