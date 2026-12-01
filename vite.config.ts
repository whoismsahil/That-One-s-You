import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

// `npm run preview` sends the same headers Vercel will, so a blocked resource shows up before launch.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
const headers = Object.fromEntries(vercel.headers[0].headers.map((h: { key: string; value: string }) => [h.key, h.value]))
// Browsers would try to upgrade the local http address, so leave these two out here.
delete headers['Strict-Transport-Security']
headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace('; upgrade-insecure-requests', '')

export default defineConfig({
  preview: { headers },
  // Never inline files as data: addresses, which the security headers do not allow for fonts.
  build: { sourcemap: false, assetsInlineLimit: 0 },
})
