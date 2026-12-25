/*
 * Stand-in for the server while the site runs locally. Accounts, baskets, orders, questions and
 * enquiries are kept in this browser's localStorage. For launch, replace the functions in
 * `actions` with API calls; the pages only talk to this file.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getVariant, offerings, totals } from '../data/catalogue.js'
import { site } from '../data/site.js'

const KEY = 'phyqnorth-dev-v1'
const empty = { users: [], userId: null, basket: [], details: null, orders: [], orderId: null, questions: [], enquiries: [], attempts: [] }

function load() {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY)) }
  } catch {
    return empty
  }
}

const reference = (prefix) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return `${prefix}-${[...bytes].map((b) => chars[b % chars.length]).join('')}`
}
export const normalise = (id) => (id.includes('@') ? id.trim().toLowerCase() : id.replace(/\D/g, '').slice(-10))

const Store = createContext(null)
export const useStore = () => useContext(Store)

/** An offering can be bought if the client marked it ready, or while test payments are on. */
export const canBuy = (offering) => offering.ready || site.paymentMode === 'test'

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* private browsing: the session still works until the tab closes */
    }
  }, [state])

  useEffect(() => {
    const sync = (e) => e.key === KEY && setState(load())
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const patch = useCallback((fn) => setState((s) => ({ ...s, ...fn(s) })), [])

  const actions = useMemo(
    () => ({
      // Each offering holds one choice, so XI, XII and both can never be bought together.
      choose(offeringId, sku) {
        patch((s) => {
          const rest = s.basket.filter((k) => getVariant(k)?.offering.id !== offeringId)
          const next = sku ? [...rest, sku] : rest
          const order = offerings.flatMap((o) => o.variants.map((v) => v.sku))
          return { basket: next.sort((a, b) => order.indexOf(a) - order.indexOf(b)) }
        })
      },
      register(form) {
        const user = { id: reference('STU'), saved: [], createdAt: Date.now(), ...form, email: normalise(form.email), mobile: normalise(form.mobile) }
        patch((s) => ({ users: [...s.users, user], userId: user.id }))
      },
      signIn: (id) => patch(() => ({ userId: id })),
      signOut: () => patch(() => ({ userId: null, details: null, orderId: null })),
      updateProfile: (form) => patch((s) => ({ users: s.users.map((u) => (u.id === s.userId ? { ...u, ...form } : u)) })),
      toggleSaved(slug) {
        patch((s) => ({
          users: s.users.map((u) =>
            u.id !== s.userId ? u : { ...u, saved: u.saved.includes(slug) ? u.saved.filter((x) => x !== slug) : [...u.saved, slug] }),
        }))
      },
      setDetails: (details) => patch(() => ({ details })),
      // Reuses an unpaid order for the same basket, so going back and forth never creates duplicates.
      startOrder() {
        patch((s) => {
          const t = totals(s.basket)
          const skus = s.basket.join()
          const open = s.orders.find((o) => o.userId === s.userId && ['created', 'failed'].includes(o.status) && o.lines.map((l) => l.sku).join() === skus)
          if (open) return { orderId: open.id, orders: s.orders.map((o) => (o === open ? { ...o, status: 'created', details: s.details } : o)) }
          const order = { id: reference('PQN'), userId: s.userId, createdAt: Date.now(), status: 'created', details: s.details, ...t, lines: t.lines.map((l) => ({ ...l, access: 'locked' })) }
          return { orders: [...s.orders, order], orderId: order.id }
        })
      },
      // Runs once per result: a paid order can never be paid or unlocked again.
      settle(orderId, result) {
        patch((s) => {
          const order = s.orders.find((o) => o.id === orderId)
          if (!order || order.status === 'paid') return {}
          const next = { ...order, status: result }
          if (result === 'paid') {
            next.paidAt = Date.now()
            next.lines = order.lines.map((l) => ({ ...l, access: 'pending' }))
          }
          return { orders: s.orders.map((o) => (o.id === orderId ? next : o)), basket: result === 'paid' ? [] : s.basket }
        })
      },
      openOrder: (orderId) => patch(() => ({ orderId })),
      ask(form) {
        const id = reference('Q')
        patch((s) => ({ questions: [...s.questions, { id, userId: s.userId, status: 'Received', createdAt: Date.now(), ...form }] }))
        return id
      },
      enquire(form) {
        const id = reference('ENQ')
        patch((s) => ({ enquiries: [...s.enquiries, { id, userId: s.userId, createdAt: Date.now(), ...form }] }))
        return id
      },
      submitChallenge: (slug, text) =>
        patch((s) => ({ attempts: [...s.attempts, { slug, text, userId: s.userId, createdAt: Date.now() }] })),
    }),
    [patch],
  )

  const value = useMemo(() => {
    const user = state.users.find((u) => u.id === state.userId) || null
    const mine = (list) => (user ? list.filter((x) => x.userId === user.id) : [])
    const orders = mine(state.orders).slice().reverse()
    return {
      ...actions,
      user,
      findUser: (id) => state.users.find((u) => u.email === normalise(id) || u.mobile === normalise(id)),
      basket: state.basket,
      details: state.details,
      orders,
      order: orders.find((o) => o.id === state.orderId) || null,
      owned: orders.filter((o) => o.status === 'paid').flatMap((o) => o.lines.map((l) => ({ ...l, orderId: o.id, paidAt: o.paidAt }))),
      questions: mine(state.questions).slice().reverse(),
      attempts: mine(state.attempts),
    }
  }, [state, actions])

  return <Store.Provider value={value}>{children}</Store.Provider>
}
