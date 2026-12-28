import type { Mood } from '../../engine/level';

export const MILKY_WAY_MOOD: Mood = { rootHz: 55, scale: [0, 2, 4, 6, 7, 11], brightnessHz: 550, bellSeconds: 6 };
export const LOCAL_GROUP_MOOD: Mood = { rootHz: 49, scale: [0, 2, 4, 6, 7, 11], brightnessHz: 450, bellSeconds: 7.5 };
export const SUPERCLUSTER_MOOD: Mood = { rootHz: 41.2, scale: [0, 2, 4, 7, 9, 11], brightnessHz: 380, bellSeconds: 9 };
export const UNIVERSE_MOOD: Mood = { rootHz: 36.7, scale: [0, 2, 7, 9, 14], brightnessHz: 320, bellSeconds: 11 };
