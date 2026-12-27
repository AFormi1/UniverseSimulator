export const DEG_TO_RAD = Math.PI / 180;
export const DAY_MS = 864e5;

// exact at both ends, even where the values are many orders of magnitude apart
export const mix = (from: number, to: number, amount: number): number => from * (1 - amount) + to * amount;

// sum of four uniform numbers, centred on zero
export const gaussianRandom = (): number => Math.random() + Math.random() + Math.random() + Math.random() - 2;
