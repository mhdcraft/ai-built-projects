import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts', 'src/seed/admin.ts'],
  format: ['esm'],
  target: 'node20',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  // @inv/shared ships as .ts source with no build step, so it must be bundled in.
  noExternal: ['@inv/shared'],
});
