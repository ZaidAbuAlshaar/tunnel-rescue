import { defineConfig } from 'vite';

// Fixed dev port: http://localhost:5173
// If this port is occupied, free it on your machine before running.
export default defineConfig({
  server: { port: 5173, strictPort: false },
});
