/** Areas of the app that are built but not ready to show. Flip a flag when its screen exists. */
export interface Features {
  lessons: boolean;
  puzzles: boolean;
}

export const FEATURES: Features = { lessons: false, puzzles: false };
