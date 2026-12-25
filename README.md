# PhyQNorth website

React site built from the client's V1.0 documents. The approved sitemap decides the routes, and the Brand &
Visual Design Guidelines V1.0 (decisions 01 to 14) decide the look: logo, colours, Manrope and Inter, grid,
buttons, Lucide icons and diagram colours. All of them are set at the top of `src/styles/site.css`.

## Run it

Needs Node.js 20.19+ or 22.12+ (https://nodejs.org).

    npm install
    npm run dev

Open http://localhost:5173. Stop it with Ctrl + C.

## Where things are

| To change | Edit |
|-|-|
| Phone, email, WhatsApp, social links, founder photo | `src/data/site.js` |
| Prices, options, what is still to be announced | `src/data/catalogue.js` |
| Glossary, concepts, questions, challenges, articles | `src/data/resources.js` |
| FAQs and policies | `src/data/faqs.js`, `src/data/legal.js` |
| Page text and layout | `src/pages/` |
| Colours, type, spacing | `src/styles/site.css` |

## What is simulated

There is no server yet. Accounts, sign-in codes, orders, questions and enquiries are saved only in the
browser that is used (`src/lib/store.jsx`). No email, SMS or payment is sent. To start again, clear the
site data for localhost in the browser.

`paymentMode: 'test'` in `src/data/site.js` lets you try every checkout result. Change it to `'off'` to
make every offering with `ready: false` accept enquiries only, as the requirements ask.

## Needed from the client before launch

- Phone, email, hours, WhatsApp and social links. The site hides them until they are filled in.
- PhyQNorth.webp, the original logo file. `public/logo.webp` is the copy inside the guidelines file, scaled down.
- A decision on the browser tab icon. The guidelines allow no compact logo, so there is none.
- A founder photo, the spelling Agarwal or Agrawal, exact degree titles, and approval of the founder message.
- Batch dates, inclusions, sample pages, access periods, test rules, the question limit and courier charges.
- Digital Notes for both classes costs 1,999, which is 1 rupee more than buying them separately. The documents keep it as approved but ask for confirmation.
- Complete legal policies. The current ones are the client's short drafts and are labelled as drafts.
- Academic review. Items marked `source: 'added'` in `resources.js` were written for this build; the rest come from the client's document. All of them show "Draft, academic review pending" until `reviewedBy` is filled in.

## Needed from development before launch

- A server for accounts, orders, questions and enquiries, with access checked on the server.
- Payments, invoices and access through Zoho, once ZoChord confirms the open points in the requirements.
- An editor or admin area for content and moderation (requirements ADM-01 to ADM-06).
- Prerendered HTML for search engines. Set `preview: false` in `site.js` and run `npm run build` to allow indexing.
