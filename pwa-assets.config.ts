import { defineConfig } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  headLinkOptions: {
    preset: '2023',
  },
  preset: {
    transparent: {
      sizes: [48, 72, 96, 144, 192, 512],
      favicons: [[48, 'favicon.ico']],
    },
    maskable: {
      sizes: [512],
      padding: 0.15,
      resizeOptions: {
        background: '#000000',
      },
    },
    apple: {
      sizes: [180],
      padding: 0.1,
      resizeOptions: {
        background: '#000000',
      },
    },
  },
  images: ['public/icon.svg'],
});
