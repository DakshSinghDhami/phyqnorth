import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Without a database on Vercel, the site is built as a demo that runs entirely in the visitor's browser
// (src/demo). Connecting a database and deploying again turns it into the real site. DEMO=yes forces it.
const demo = process.env.DEMO === 'yes' || (!!process.env.VERCEL && !process.env.DATABASE_URL)
const standIn = (name) => fileURLToPath(new URL(`./src/demo/node/${name}.js`, import.meta.url))

// `npm run dev` starts server/index.js, which runs Vite and the API together on one address.
export default defineConfig({
  plugins: [react()],
  define: { __DEMO__: JSON.stringify(demo) },
  // Only the demo imports server code into the browser. These stand in for the parts that need Node.js.
  resolve: { alias: demo ? { express: standIn('express'), nodemailer: standIn('nodemailer'), 'node:crypto': standIn('crypto'), 'node:util': standIn('util') } : {} },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
})
