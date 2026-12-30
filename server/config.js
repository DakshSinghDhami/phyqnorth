/* Settings from the environment (or a .env file). See .env.example for what each one does. */
import { existsSync } from 'node:fs'

export function loadConfig(env = process.env, argv = process.argv) {
  if (env === process.env && existsSync('.env')) process.loadEnvFile('.env')
  const production = argv.includes('--production') || env.NODE_ENV === 'production'
  const url = (env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`) || `http://localhost:${env.PORT || 5173}`).replace(/\/$/, '')
  const config = {
    production,
    port: Number(env.PORT || 5173),
    url,
    databaseUrl: env.DATABASE_URL || null,
    dataDir: env.DATA_DIR || '.data/db',
    setupKey: env.SETUP_KEY || null,
    cronSecret: env.CRON_SECRET || null,
    mail: { url: env.SMTP_URL || null, from: env.MAIL_FROM || null },
    razorpay: env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
      ? { id: env.RAZORPAY_KEY_ID, secret: env.RAZORPAY_KEY_SECRET, webhook: env.RAZORPAY_WEBHOOK_SECRET || null } : null,
    zoho: env.ZOHO_PAYMENTS_ACCOUNT_ID && env.ZOHO_REFRESH_TOKEN
      ? {
          account: env.ZOHO_PAYMENTS_ACCOUNT_ID, apiKey: env.ZOHO_PAYMENTS_API_KEY,
          clientId: env.ZOHO_CLIENT_ID, clientSecret: env.ZOHO_CLIENT_SECRET, refreshToken: env.ZOHO_REFRESH_TOKEN,
          api: env.ZOHO_PAYMENTS_API || 'https://payments.zoho.in/api/v1', accounts: env.ZOHO_ACCOUNTS_URL || 'https://accounts.zoho.in',
          sandbox: env.ZOHO_PAYMENTS_SANDBOX === 'yes',
        } : null,
    allowLive: env.ALLOW_LIVE_PAYMENTS === 'yes',
  }
  // Test payments unlock purchases for free. On a public site they need TEST_PAYMENTS=yes, for a demonstration only.
  config.payments = config.razorpay ? 'razorpay' : config.zoho ? 'zoho' : production && env.TEST_PAYMENTS !== 'yes' ? 'off' : 'test'
  const live = config.razorpay ? config.razorpay.id.startsWith('rzp_live') : config.zoho && !config.zoho.sandbox
  if (live && !(production && config.allowLive)) {
    throw new Error('Live payment keys found. They are accepted only in production with ALLOW_LIVE_PAYMENTS=yes. Use the provider’s test keys here.')
  }
  if (production && !config.databaseUrl && env.ALLOW_COMING_SOON !== 'yes') throw new Error('Set DATABASE_URL before running in production.')
  if (production && !url.startsWith('https://') && !/\/\/localhost[:/]?/.test(url)) throw new Error('SITE_URL must start with https:// in production.')
  return config
}
