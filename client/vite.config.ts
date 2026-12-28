import { createHash } from 'node:crypto'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/**
 * Adds a Content Security Policy to production builds, so a script injected through some bug
 * can't run or send data elsewhere. Inline scripts (the theme setter) are allowed by hash,
 * computed from the built page so the hash can't go stale.
 * Dev is left alone: Vite's hot reload relies on inline scripts.
 * (frame-ancestors can't be set from a meta tag: the static host's headers should add it.)
 */
function contentSecurityPolicy(apiUrl: string | undefined): Plugin {
  const apiOrigin = apiUrl ? new URL(apiUrl).origin : ''
  return {
    name: 'rankrecs-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const inlineHashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
          (match) => `'sha256-${createHash('sha256').update(match[1]!).digest('base64')}'`,
        )
        const GOOGLE = 'https://accounts.google.com/gsi/'
        const policy = [
          "default-src 'self'",
          `script-src 'self' ${GOOGLE}client ${inlineHashes.join(' ')}`,
          // Google's button injects its own styles; style attributes are low risk.
          `style-src 'self' 'unsafe-inline' ${GOOGLE}style`,
          // Steam store art and avatars, Google and Discord profile pictures.
          "img-src 'self' data: https://*.steamstatic.com https://media.steampowered.com https://steamcdn-a.akamaihd.net https://*.googleusercontent.com https://cdn.discordapp.com",
          `connect-src 'self' ${apiOrigin} ${GOOGLE}`.replace(/\s+/g, ' '),
          `frame-src ${GOOGLE}`,
          "font-src 'self'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ')
        // After the charset tag, which must come first.
        return html.replace(/(<meta charset=[^>]*>)/i, `$1\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`)
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), contentSecurityPolicy(loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL)],
  server: {
    // In dev, the client calls /api/... on its own origin and Vite forwards it to Express.
    // Native (Capacitor) builds set VITE_API_URL to the deployed API instead.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  test: {
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
  },
}))
