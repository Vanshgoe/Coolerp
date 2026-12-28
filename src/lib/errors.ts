import axios from 'axios';

export function authError(error: unknown, action: 'login' | 'register'): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Cannot reach CoolERP. Check your connection and try again.';
    if (error.response.status === 429) return 'Too many attempts. Please try again later.';
    if (action === 'login' && [400, 401, 403].includes(error.response.status)) {
      return 'Invalid email or password.';
    }
    if (action === 'register' && error.response.status === 400 &&
        error.response.data?.error === 'User already exists') {
      return 'An account with this email already exists. Try signing in.';
    }
  }
  return action === 'login' ? 'Could not sign in. Please try again.' : 'Could not create your account. Please try again.';
}

export function copilotError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Cannot reach Copilot. Check your connection and try again.';
    if ([401, 403].includes(error.response.status)) return 'Please sign in again to use Copilot.';
    if (error.response.status === 503) return error.response.data?.error || 'Copilot is temporarily unavailable.';
  }
  return 'Copilot could not process your request. Please try again.';
}
