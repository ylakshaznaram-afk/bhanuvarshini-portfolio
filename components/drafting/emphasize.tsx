import * as React from 'react';

/**
 * Sets the figures in a line of her own text in the drawing face, lit amber as
 * the control center lights its headline figures, so a reader scanning a list
 * of highlights finds the numbers first. Only formatting changes; the words
 * are exactly as written in the CMS.
 *
 * A figure is a percentage, a multiple, or a number with a thousands
 * separator or a trailing plus. Bare digits inside names such as "S3",
 * "EKS" or "FP8" are left alone.
 */
const FIGURE = /([+−-]?\d[\d,.]*\s?%|\d[\d,.]*×|\d{1,3}(?:,\d{3})+\+?|\d[\d.]*k\+|\d+\+)/g;

export function emphasize(text: string): React.ReactNode {
  const parts = text.split(FIGURE);
  if (parts.length === 1) return text;
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <strong
        key={index}
        className="d-tech font-semibold text-d-signal [text-shadow:0_0_14px_rgb(var(--d-signal)/0.45)]"
      >
        {part}
      </strong>
    ) : (
      <React.Fragment key={index}>{part}</React.Fragment>
    ),
  );
}
