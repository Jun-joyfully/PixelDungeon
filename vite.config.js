import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' 로 빌드하면 GitHub Pages 하위 경로나 file:// 에서도 열림
export default defineConfig({ plugins: [react()], base: './' });
