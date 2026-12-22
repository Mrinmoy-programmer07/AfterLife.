/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { nodePolyfills } from 'vite-plugin-node-polyfills';

export default defineConfig({
  plugins: [
    react(),
    // stellar-sdk and the wallet kit expect Buffer, process and global
    nodePolyfills({ globals: { Buffer: true, global: true, process: true } }),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
    // One copy of stellar-base, or instanceof checks fail across packages
    dedupe: ['@stellar/stellar-base', '@stellar/stellar-sdk'],
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      output: {
        manualChunks: {
          stellar: ['@stellar/stellar-sdk'],
          three: ['three', '@react-three/fiber', '@react-three/drei'],
        },
      },
    },
  },
  optimizeDeps: {
    include: ['@stellar/stellar-sdk', '@creit.tech/stellar-wallets-kit', 'buffer'],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
