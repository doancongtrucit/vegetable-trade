import type { MetadataRoute } from 'next'

/** "Add to Home Screen": opens full screen like an app, with the wooden icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Thương Vụ Rau Củ — Vegetable Stock',
    short_name: 'Rau Củ',
    description: 'Bảng giá chung cho board game Thương Vụ Rau Củ · Vegetable Stock price board',
    start_url: '/',
    display: 'standalone',
    background_color: '#5b3a1e',
    theme_color: '#5b3a1e',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
