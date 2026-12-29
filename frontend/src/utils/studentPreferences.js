export const DEFAULT_PREFERENCES = { securityAlerts: true, gateActivity: true }

const keyFor = (userId) => `studentPortalSettings:${userId || 'guest'}`

export function loadPreferences(userId) {
  try {
    const parsed = JSON.parse(localStorage.getItem(keyFor(userId)) || '{}')
    return { ...DEFAULT_PREFERENCES, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

export function savePreferences(userId, preferences) {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(preferences))
  } catch {
    /* Storage can be unavailable in private browsing; the choice lasts for this visit. */
  }
}
