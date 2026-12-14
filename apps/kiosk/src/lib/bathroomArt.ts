/** Phone link the bathroom QR opens. */
export function bathroomArtUrl(token: string) {
  const base = (import.meta.env.VITE_BATHROOM_ART_URL as string | undefined)?.replace(/\/$/, '')
    || 'https://chung-smart-home.vercel.app/bathroom-art'
  // Path token is captured once, stored on the phone, then hidden from the address bar.
  return `${base}/t/${encodeURIComponent(token)}`
}
