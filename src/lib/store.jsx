/*
 * What the pages know about the visitor. The account, orders and access always come from the server.
 * Only the unfinished selection is kept in the browser, so it survives signing up.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { applyCatalogue, getVariant, offerings } from '../data/catalogue.js'
import { faqs } from '../data/faqs.js'
import { applyContent } from '../data/resources.js'
import { site } from '../data/site.js'
import { api } from './api.js'

const Store = createContext(null)
export const useStore = () => useContext(Store)

/** The server decides what can be bought. If it cannot be reached, nothing can. */
export const canBuy = (offering) => !!offering.open

const guest = { user: null, orders: [], owned: [], questions: [], attempts: [], unread: 0 }
const readJson = (key, fallback) => {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
const keep = (box, key, value) => {
  try {
    value == null ? box().removeItem(key) : box().setItem(key, JSON.stringify(value))
  } catch {
    /* private browsing: the selection lasts until the tab closes */
  }
}
const clean = (basket) => basket.filter((sku) => getVariant(sku))

function applySite(s) {
  applyCatalogue(s.offerings)
  applyContent(s.content, faqs)
  Object.assign(site.contact, s.contact)
  Object.assign(site.social, s.social)
  Object.assign(site, { payments: s.payments, courier: s.courier, questionLimit: s.questionLimit, responseTarget: s.responseTarget, development: s.development })
}

/** Called once before the first page is shown. The public pages still open if the server is away. */
export async function loadInitial() {
  // The demo starts only when it is needed. Until then the built-in prices are shown.
  if (__DEMO__) {
    for (const o of offerings) Object.assign(o, { open: true, full: false, batches: [] })
    site.payments = 'test'
    return { me: guest, online: true }
  }
  const [s, me] = await Promise.all([api('/site').catch(() => null), api('/me').catch(() => null)])
  if (s) applySite(s)
  return { me: { ...guest, ...me }, online: !!s }
}

export function StoreProvider({ initial, children }) {
  const [me, setMe] = useState(initial.me)
  const [online, setOnline] = useState(initial.online)
  const [version, setVersion] = useState(0)
  const [basket, setBasket] = useState(() => clean(readJson('pqn-basket', [])))
  const [batches, setBatches] = useState(() => readJson('pqn-batches', {}))
  const [details, setDetails] = useState(() => readJson('pqn-details', null))
  useEffect(() => keep(() => localStorage, 'pqn-basket', basket), [basket])
  useEffect(() => keep(() => localStorage, 'pqn-batches', batches), [batches])
  // An address stays only for this visit.
  useEffect(() => keep(() => sessionStorage, 'pqn-details', details), [details])

  const refresh = useCallback(async () => { const m = { ...guest, ...(await api('/me')) }; setMe(m); return m }, [])
  const refreshSite = useCallback(async () => { applySite(await api('/site')); setOnline(true); setVersion((v) => v + 1) }, [])

  const actions = useMemo(() => ({
    refresh, refreshSite,
    // Each offering holds one choice, so XI, XII and both can never be bought together.
    choose(offeringId, sku) {
      const order = offerings.flatMap((o) => o.variants.map((v) => v.sku))
      setBasket((b) => [...b.filter((k) => getVariant(k)?.offering.id !== offeringId), ...(sku ? [sku] : [])].sort((x, y) => order.indexOf(x) - order.indexOf(y)))
      if (!sku) setBatches(({ [offeringId]: _, ...rest }) => rest)
    },
    chooseBatch: (offeringId, id) => setBatches((b) => ({ ...b, [offeringId]: id })),
    setDetails,
    clearSelection() { setBasket([]); setBatches({}); setDetails(null) },
    async signOut() {
      await api('/auth/logout', {}).catch(() => {})
      setDetails(null)
      setMe(guest)
    },
    async setSaved(slug, on) {
      setMe((m) => ({ ...m, user: { ...m.user, saved: on ? [slug, ...m.user.saved.filter((x) => x !== slug)] : m.user.saved.filter((x) => x !== slug) } }))
      await api('/saved', { slug, on }).catch(refresh)
    },
  }), [refresh, refreshSite])

  const value = useMemo(() => ({ ...me, ...actions, online, version, basket, batches, details }), [me, actions, online, version, basket, batches, details])
  return <Store.Provider value={value}>{children}</Store.Provider>
}
