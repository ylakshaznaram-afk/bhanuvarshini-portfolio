import { ImageResponse } from 'next/og';

/**
 * The browser tab icon, drawn rather than shipped as a binary so it stays in
 * step with the portfolio palette. Without this the tab shows a generic globe.
 */
export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#111a16',
          color: '#f2f1ec',
          fontSize: 16,
          fontWeight: 700,
          letterSpacing: '-0.04em',
          borderRadius: 7,
        }}
      >
        BV
      </div>
    ),
    { ...size },
  );
}
