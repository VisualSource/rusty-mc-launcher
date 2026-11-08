/// <reference types="vitest" />
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tanstackRouter(), react({
    compiler: {
      reportDiagnostics: true,
    }
  }), tailwindcss()],
  resolve: {
    tsconfigPaths: true
  },
  optimizeDeps: {
    entries: "index.html"
  },
  clearScreen: false,
  server: {
    watch: {
      ignored: [
        "src-tauri",
        "launcher-lib",
        "patches",
        "profiling"
      ].map(file => resolve(import.meta.dirname, file)),
    },
  },
});