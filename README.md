# PhyQNorth website

The public site, student accounts, enrolment, dashboard, tests and staff area, built from the client's V1.0
documents. The approved sitemap decides the routes, and the Brand & Visual Design Guidelines V1.0
(decisions 01 to 14) decide the look, set at the top of `src/styles/site.css`.

React 19 and Vite in front, Express behind it, PostgreSQL for the data.

## Run it on your computer

Needs Node.js 20.19+ or 22.12+ (https://nodejs.org).

    npm install
    npm run dev

1. Open http://localhost:5173/admin and create the first administrator.
2. On the staff overview, choose "Add sample content" to get sample batches, classes, notes and a test.
3. In a private window, open http://localhost:5173/enrol and go through it as a student.

Nothing else is needed. The data is kept in `.data/`, sign-in codes are shown on the screen because no email
account is connected, and payments are test payments where no money moves. Delete `.data/` to start again.

## Put it online with Vercel

Without a database, Vercel builds a **demo**. Push to GitHub and it works, with no settings: the platform runs in
each visitor's own browser (`src/demo`), with sample content and test payments. Nothing is sent or shared, and
each visitor has a private copy. The logins are shown on the login page:

| | Email | Password |
|-|-|-|
| Student | student@demo.phyqnorth.com | student-demo |
| Staff | staff@demo.phyqnorth.com | staff-demo |

They exist only in the demo. To see the demo on your computer: `DEMO=yes npm run build`, then `npx vite preview`.

To turn the demo into the real site, connect a database:

1. Create a PostgreSQL database, for example at Supabase or Neon, and copy its pooled connection string.
2. In Vercel, open Project > Settings > Environment Variables and add `DATABASE_URL`, `SMTP_URL`, `MAIL_FROM`,
   `SITE_URL`, `SETUP_KEY` and `CRON_SECRET`. `.env.example` explains each one. Never put them in GitHub.
3. Deploy again. The demo and its logins are gone, and the tables are created on the first request.
4. Open `/admin/setup`, enter the `SETUP_KEY` and create the first administrator.
5. To try the real site without a payment provider, set `TEST_PAYMENTS=yes`: anybody can then "buy" without
   paying. Remove it before launch.

It also runs on any Node.js server: `npm run build`, then `npm start`.

## Payments

Razorpay and Zoho Payments are both written. Fill in the keys of one. Give the provider this webhook address:
`https://<your address>/api/webhooks/payments`. A purchase opens only after the server has confirmed the payment
with the provider. Neither has been tried with a real provider account yet: test every result with test keys first.

Live keys are refused until `ALLOW_LIVE_PAYMENTS=yes`. With a real provider, an offering can be bought only when
it is marked as ready under "Prices and enrolment" in the staff area. Until then it takes enquiries.

## Staff area

`/admin`. Orders and dispatch, classroom check-in, students, questions, challenges, enquiries, batches, classes,
notes, tests, library and FAQs, prices, contact details, staff, reports and an activity record. Each person sees
only what their role allows: editor, reviewer, publisher, support, finance or admin.

## Where things are

| To change | Go to |
|-|-|
| Contact details, prices, batches, classes, tests, notes, library, FAQs | Staff area |
| Page text and layout | `src/pages/` |
| Colours, type, spacing | `src/styles/site.css` |
| Built-in library, policies | `src/data/resources.js`, `src/data/legal.js` |
| Accounts, payments, access rules | `server/` |
| Database tables | `server/migrations/`: add a new numbered file, never edit one that has run |

`npm test` checks accounts, orders, payments, access, tests and staff permissions on a temporary database.

## Needed from the client before launch

- Phone, email, hours, WhatsApp and social links. The site hides them until they are filled in.
- Batch dates and links, inclusions, sample pages, access periods, tests, notes, question limit and courier charges.
- A founder photo, the spelling Agarwal or Agrawal, exact degree titles, and approval of the founder message.
- PhyQNorth.webp, the original logo file. `public/logo.webp` is the copy inside the guidelines file, scaled down.
- A decision on the browser tab icon. The guidelines allow no compact logo, so there is none.
- Digital Notes for both classes costs 1,999, which is 1 rupee more than buying them separately. Please confirm.
- Complete legal policies and GST invoice details. The policies are the client's short drafts, labelled as drafts.
- Academic review. Items marked `source: 'added'` in `resources.js` were written for this build.

At launch, set `preview: false` in `src/data/site.js` so that search engines can list the site.
