/* The demo never sends email. */
export default { createTransport() { throw new Error('The demo cannot send email.') } }
