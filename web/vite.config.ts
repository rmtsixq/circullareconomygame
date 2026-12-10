import { defineConfig } from 'vite';

export default defineConfig({
  // Set the base directory
  base: '/',

  // Set the project root directory (relative to the config file)
  root: './src',

  // Set the directory to serve static files from (relative to the root)
  publicDir: './public',

  // Set the build output directory
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    // Three.js gets its own file so browsers keep it cached between game updates
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  },

  resolve: {
    alias: {
      '@': '/src'
    }
  }
});
