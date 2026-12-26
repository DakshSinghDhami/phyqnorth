/* What anyone can read, and the contact form. */
import { z } from 'zod'
import { blank, field } from './auth.js'
import { getCatalogue } from './catalogue.js'
import { Oops, json, notify, parse, ref } from './lib.js'

export const enquiryCategories = ['programme', 'guidance', 'parent', 'payment', 'technical', 'general']

export function publicRoutes(r, ctx) {
  const { db, config } = ctx

  r.get('/site', async (req, res) => {
    const [{ offerings, settings }, content] = await Promise.all([
      getCatalogue(db, config, req.user?.id),
      db.all(`select type, slug, live as data, status from content where live is not null or status = 'archived'`),
    ])
    res.json({
      payments: config.payments,
      // Lets the admin area offer first-time setup and sample data on a developer's computer.
      development: !config.production,
      contact: settings.contact, social: settings.social, courier: settings.courier, questionLimit: settings.questionLimit, responseTarget: settings.responseTarget,
      offerings: offerings.map((o) => ({ id: o.id, ready: o.ready, open: o.open, full: o.full, pending: o.pending, accessDays: o.accessDays, batches: o.batches, prices: Object.fromEntries(o.variants.map((v) => [v.sku, v.price])) })),
      content: content.map((c) => (c.data ? { type: c.type, slug: c.slug, data: c.data } : { type: c.type, slug: c.slug, hidden: true })),
    })
  })

  r.post('/enquiries', async (req, res) => {
    const v = parse(z.object({
      name: field.text('Enter your full name.', 100), email: field.email, mobile: field.mobile, category: z.enum(enquiryCategories, { error: 'Choose the category that fits best.' }),
      message: field.text('Tell us how we can help.', 4000), consent: field.ticked('Tick this box so that we can contact you about the enquiry.'),
      status: blank(z.string().max(60)), offering: blank(z.string().max(60)), orderRef: blank(z.string().trim().max(40)), issue: blank(z.string().max(60)), source: blank(z.string().max(200)),
    }), req.body)
    const today = await db.one(`select count(*)::int as n from enquiries where email = $1 and created_at > now() - interval '1 day'`, v.email)
    if (today.n >= 10) throw new Oops(429, 'We already have several enquiries from you today. Please wait for a reply.')
    const id = ref('ENQ')
    const data = Object.fromEntries(Object.entries({ status: v.status, offering: v.offering, orderRef: v.orderRef, issue: v.issue }).filter(([, x]) => x))
    await db.all(`insert into enquiries (id, user_id, category, name, email, mobile, message, data, source, consent_at) values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, now())`,
      id, req.user?.id ?? null, v.category, v.name, v.email, v.mobile, v.message, json(data), v.source)
    await ctx.mail.send(v.email, 'We have received your PhyQNorth enquiry', `Hello ${v.name},\n\nYour enquiry reference is ${id}. We will review the details you provided.`)
    res.json({ id })
  })
}

export async function supportRequest(ctx, user, v) {
  const id = ref('ENQ')
  await ctx.db.all(`insert into enquiries (id, user_id, category, name, email, mobile, message, data, source, consent_at) values ($1, $2, 'support', $3, $4, $5, $6, $7::jsonb, 'Student dashboard', now())`,
    id, user.id, user.name, user.email, user.mobile, v.message, json({ issue: v.issue, ...(v.orderRef && { orderRef: v.orderRef }) }))
  await notify(ctx, user, { title: `Support request ${id} received`, link: '/student/support' })
  return id
}
