import { defineConfig } from 'vitest/config'
import { vast } from './vite.eigen'

// Tests tegen de Firebase-emulator: npm run test:regels (heeft Java 21 nodig).
export default defineConfig({
  define: vast(false),
  test: { include: ['tests-regels/**/*.test.ts'], fileParallelism: false, testTimeout: 20_000, hookTimeout: 20_000 },
})
