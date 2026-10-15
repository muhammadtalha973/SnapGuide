const USERS_KEY = 'snapguide.users'
const SESSION_KEY = 'snapguide.session'

function loadUsers() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(USERS_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveUsers(users) {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function loadSession() {
  try {
    return JSON.parse(window.localStorage.getItem(SESSION_KEY) || 'null')
  } catch {
    return null
  }
}

function saveSession(user) {
  const session = { id: user.id, name: user.name, email: user.email }
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

async function hashPassword(password) {
  const data = new TextEncoder().encode(password)
  const buffer = await window.crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email }
}

/**
 * DEMO ONLY.
 * Stores accounts in this browser. Replace with POST /api/auth/signup.
 */
export async function mockSignup({ name, email, password }) {
  const users = loadUsers()
  const normalized = email.trim().toLowerCase()

  if (users.some((user) => user.email === normalized)) {
    throw new Error('An account with that email already exists.')
  }

  const user = {
    id: window.crypto.randomUUID(),
    name: name.trim(),
    email: normalized,
    passwordHash: await hashPassword(password),
  }

  saveUsers([...users, user])
  return saveSession(user)
}

/**
 * DEMO ONLY.
 * Replace with POST /api/auth/login.
 */
export async function mockLogin({ email, password }) {
  const users = loadUsers()
  const normalized = email.trim().toLowerCase()
  const passwordHash = await hashPassword(password)
  const user = users.find((entry) => entry.email === normalized && entry.passwordHash === passwordHash)

  if (!user) {
    throw new Error('Incorrect email or password.')
  }

  return saveSession(user)
}

export function mockLogout() {
  window.localStorage.removeItem(SESSION_KEY)
}

export function getSessionUser() {
  const session = loadSession()
  return session ? publicUser(session) : null
}
