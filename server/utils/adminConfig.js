export const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'hiral2005gajjar@gmail.com'
).trim().toLowerCase();

export function isAdminEmail(email) {
  return typeof email === 'string' && email.trim().toLowerCase() === ADMIN_EMAIL;
}
