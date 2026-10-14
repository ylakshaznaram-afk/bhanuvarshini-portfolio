import { Instrument_Sans, Martian_Mono } from 'next/font/google';

/**
 * The two faces of the exploded design.
 *
 * Instrument Sans carries display and text; its width axis gives condensed
 * labels without a third family. Martian Mono sets callouts, dimensions and
 * figures, the way lettering sits on an engineering drawing.
 *
 * Loaded here rather than in the root layout so only routes that render this
 * design preload them; the admin keeps its own fonts.
 */
export const displayFont = Instrument_Sans({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-display',
  display: 'swap',
});

export const techFont = Martian_Mono({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-tech',
  display: 'swap',
});

export const draftingFontVariables = `${displayFont.variable} ${techFont.variable}`;
