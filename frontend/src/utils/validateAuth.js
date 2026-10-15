export function validateName(name) {
  const value = name.trim()
  if (!value) return 'Enter your name.'
  if (value.length < 2) return 'Name must be at least 2 characters.'
  return ''
}

export function validateEmail(email) {
  const value = email.trim()
  if (!value) return 'Enter your email.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter a valid email address.'
  return ''
}

export function validatePassword(password, { isNew = false } = {}) {
  if (!password) return 'Enter your password.'
  if (isNew && password.length < 8) return 'Password must be at least 8 characters.'
  return ''
}

export function validatePasswordConfirm(password, confirm) {
  if (!confirm) return 'Confirm your password.'
  if (password !== confirm) return 'Passwords do not match.'
  return ''
}
