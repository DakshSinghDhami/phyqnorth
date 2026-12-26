/* Opens the payment provider's own window. Card and UPI details are typed there and never reach this site. */
import { ApiError } from './api.js'

const load = (src) => new Promise((done, fail) => {
  if (document.querySelector(`script[src="${src}"]`)) return done()
  const s = Object.assign(document.createElement('script'), { src, onload: done, onerror: () => { s.remove(); fail(new ApiError(0, { error: 'The payment window could not open. Check your connection and try again.' })) } })
  document.head.append(s)
})

const open = {
  /** Resolves when the student has paid or closed the window. */
  async razorpay(p) {
    await load('https://checkout.razorpay.com/v1/checkout.js')
    await new Promise((done) => new window.Razorpay({
      key: p.key, order_id: p.order_id, amount: p.amount, currency: p.currency, name: 'PhyQNorth', description: `Order ${p.order}`,
      prefill: { name: p.name, email: p.email, contact: p.mobile }, theme: { color: '#24396d' }, handler: done, modal: { ondismiss: done },
    }).open())
  },
  async zoho(p) {
    await load('https://static.zohocdn.com/zpay/zpay-js/v1/zpayments.js')
    const widget = new window.ZPayments({ account_id: p.account_id, domain: 'IN', otherOptions: { api_key: p.api_key, ...(p.sandbox && { is_test_mode: true }) } })
    try {
      await widget.requestPaymentMethod({ amount: p.amount, currency_code: p.currency, payments_session_id: p.session, currency_symbol: '₹', business: 'PhyQNorth', description: `Order ${p.order}`, reference_number: p.order, address: { name: p.name, email: p.email, phone: p.mobile } })
    } catch {
      /* closed or failed: the server finds out which */
    } finally {
      await widget.close?.()
    }
  },
}
export const openCheckout = (p) => open[p.provider](p)
