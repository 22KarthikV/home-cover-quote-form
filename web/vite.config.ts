import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Settings such as VITE_API_URL come from the .env file in the repository root.
export default defineConfig({ plugins: [react()], envDir: '..' });
