import coreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

/** eslint-config-next 16 ships native flat configs, so no FlatCompat shim. */
const config = [
  // public/control-center is a standalone page with three.js vendored in.
  { ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', 'public/control-center/**'] },
  ...coreWebVitals,
  ...nextTypescript,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // React Three Fiber is imperative by design: every frame mutates the
    // three.js scene graph in place (camera.position.x += ..., mesh.rotation.y
    // += ...). Those objects are not React state, so this rule does not apply.
    files: ['components/three/**/*.{ts,tsx}'],
    rules: { 'react-hooks/immutability': 'off' },
  },
];

export default config;
