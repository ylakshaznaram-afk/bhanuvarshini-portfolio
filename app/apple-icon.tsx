import { ImageResponse } from 'next/og';

/** The home-screen icon when the portfolio is saved to an iPhone or iPad. */
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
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
          fontSize: 82,
          fontWeight: 700,
          letterSpacing: '-0.05em',
        }}
      >
        BV
      </div>
    ),
    { ...size },
  );
}
