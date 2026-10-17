/**
 * The drawing palettes as hex values.
 *
 * WebGL materials cannot read CSS variables, so these mirror the tokens in
 * app/drafting.css. Change one and change the other.
 */

export type Print = 'whiteprint' | 'cyanotype' | 'hologram';

export interface PrintPalette {
  ground: string;
  ink: string;
  ink2: string;
  signal: string;
  /** How much ink each face takes, when this print shades faces its own way. */
  faces?: { top: number; front: number; side: number };
  /** Lettering, when it is not the line colour. */
  text?: string;
}

export const PRINTS: Record<Print, PrintPalette> = {
  whiteprint: { ground: '#f1f2ee', ink: '#132845', ink2: '#4a576e', signal: '#b93d0b' },
  cyanotype: { ground: '#0f2a4a', ink: '#eef2f7', ink2: '#a8b8cd', signal: '#ff9a52' },
  // The control center's: cyan lines on tinted glass, amber for the active part.
  hologram: {
    ground: '#040810',
    ink: '#5cd6ff',
    ink2: '#5f86a8',
    signal: '#ffa04f',
    faces: { top: 0.07, front: 0.12, side: 0.18 },
    text: '#eaf1fa',
  },
};

/**
 * How much ink each face of a solid takes, mixed into the ground. Faces are
 * shaded by orientation rather than lit, the way a technical illustration is:
 * top lightest, the right-hand side darkest.
 */
export const FACE_INK = { top: 0.035, front: 0.085, side: 0.14 } as const;
export const FACE_SIGNAL = { top: 0.1, front: 0.2, side: 0.3 } as const;
