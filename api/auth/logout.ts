import { clearSessionCookie, redirect } from '../_lib/session.js'

export function GET(): Response {
  return redirect('/', [clearSessionCookie()])
}
