/**
 * The drawing palettes as hex values.
 *
 * WebGL materials cannot read CSS variables, so these mirror the tokens in
 * app/drafting.css. Change one and change the other.
 */

export type Print = 'whiteprint' | 'cyanotype';

export interface PrintPalette {
  ground: string;
  ink: string;
  ink2: string;
  signal: string;
}

export const PRINTS: Record<Print, PrintPalette> = {
  whiteprint: { ground: '#f1f2ee', ink: '#132845', ink2: '#4a576e', signal: '#b93d0b' },
  cyanotype: { ground: '#0f2a4a', ink: '#eef2f7', ink2: '#a8b8cd', signal: '#ff9a52' },
};

/**
 * How much ink each face of a solid takes, mixed into the ground. Faces are
 * shaded by orientation rather than lit, the way a technical illustration is:
 * top lightest, the right-hand side darkest.
 */
export const FACE_INK = { top: 0.035, front: 0.085, side: 0.14 } as const;
export const FACE_SIGNAL = { top: 0.1, front: 0.2, side: 0.3 } as const;
