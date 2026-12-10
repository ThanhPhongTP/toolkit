import { createCodeChallenge, createCodeVerifier, createState } from '../../_lib/pkce.js'
import { redirect, serializeCookie } from '../../_lib/session.js'

const TEMP_COOKIE_MAX_AGE = 10 * 60 // 10 phút

export function GET(): Response {
  const appId = process.env.ZALO_APP_ID
  const redirectUri = process.env.ZALO_REDIRECT_URI
  if (!appId || !redirectUri) {
    return new Response('Thiếu ZALO_APP_ID hoặc ZALO_REDIRECT_URI', { status: 500 })
  }

  const verifier = createCodeVerifier()
  const state = createState()

  const url = new URL('https://oauth.zaloapp.com/v4/permission')
  url.searchParams.set('app_id', appId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('code_challenge', createCodeChallenge(verifier))
  url.searchParams.set('state', state)

  return redirect(url.toString(), [
    serializeCookie('zalo_verifier', verifier, TEMP_COOKIE_MAX_AGE),
    serializeCookie('zalo_state', state, TEMP_COOKIE_MAX_AGE),
  ])
}
