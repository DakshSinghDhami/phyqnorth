import nodemailer from 'nodemailer'
import { ref } from './lib.js'

/*
 * Every message is written to the `emails` table first and then sent, so nothing is lost if sending
 * fails. With no SMTP_URL nothing is sent: the record says so, and codes are shown on screen in development.
 */
export function createMail(db, config) {
  const transport = config.mail.url && nodemailer.createTransport({ url: config.mail.url, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000 })
  return {
    ready: !!transport,
    async send(to, subject, text, { secret = false } = {}) {
      const id = ref('EML', 12)
      const body = `${text}\n\nPhyQNorth\n${config.url}`
      const status = transport ? 'queued' : 'not set up'
      // One-time codes are never kept in the record.
      await db.all('insert into emails (id, recipient, subject, text, status) values ($1, $2, $3, $4, $5)', id, to, subject, secret ? '(one-time code, not stored)' : body, status)
      if (!transport) return false
      // A message that cannot be sent never stops the page. It stays in the list with its error.
      const error = await transport.sendMail({ from: config.mail.from, to, subject, text: body }).then(() => null, (e) => e.message)
      await db.all('update emails set status = $2, error = $3 where id = $1', id, error ? 'failed' : 'sent', error)
      return !error
    },
  }
}
