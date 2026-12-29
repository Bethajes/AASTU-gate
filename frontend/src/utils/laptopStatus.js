/** One plain-language status per laptop. The most urgent condition wins. */
export function laptopStatus(laptop) {
  if (laptop.security_status === 'STOLEN') return { key: 'STOLEN', label: 'Reported stolen', tone: 'bad' }
  if (laptop.security_status === 'LOST') return { key: 'LOST', label: 'Reported lost', tone: 'bad' }
  if (laptop.verification_status === 'BLOCKED') return { key: 'BLOCKED', label: 'Blocked', tone: 'bad' }
  if (laptop.verification_status === 'VERIFIED') return { key: 'VERIFIED', label: 'Verified', tone: 'ok' }
  return { key: 'PENDING', label: 'Waiting for verification', tone: 'wait' }
}

export const isReported = (laptop) => ['LOST', 'STOLEN'].includes(laptop.security_status)

export const needsAttention = (laptop) => laptopStatus(laptop).tone === 'bad'

export const formatGateCode = (code) => String(code || '').replace(/(\d{4})(?=\d)/g, '$1 ')
