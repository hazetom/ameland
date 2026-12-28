/** Haalt de familiecode uit een geplakte link of losse code. */
export function leesCode(invoer: string): string | null {
  const t = invoer.trim()
  const code = /#f=([^&\s]+)/.exec(t)?.[1] ?? t
  return /^[A-Za-z0-9_-]{24,}$/.test(code) ? code : null
}
