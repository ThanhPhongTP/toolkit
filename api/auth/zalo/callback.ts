import {
  createSessionCookie,
  getCookie,
  redirect,
  serializeCookie,
} from '../../_lib/session.js'

interface ZaloTokenResponse {
  access_token?: string
  expires_in?: string | number
  error?: number
  error_name?: string
  error_description?: string
}

interface ZaloMeResponse {
  id?: string
  name?: string
  picture?: { data?: { url?: string } }
  error?: number
  message?: string
}

export async function GET(request: Request): Promise<Response> {
  const clearTemp = [serializeCookie('zalo_verifier', '', 0), serializeCookie('zalo_state', '', 0)]
  const fail = (reason: string, detail = '') => {
    console.error('[zalo-login]', reason, detail)
    const q = new URLSearchParams({ login: 'failed', reason })
    if (detail.trim()) q.set('detail', detail.trim().slice(0, 200))
    return redirect(`/?${q}`, clearTemp)
  }

  const params = new URL(request.url).searchParams
  const code = params.get('code')
  const state = params.get('state')
  const verifier = getCookie(request, 'zalo_verifier')

  if (!code) return fail('missing_code', params.get('error') ?? '')
  if (!state || state !== getCookie(request, 'zalo_state')) return fail('state_mismatch')
  if (!verifier) return fail('missing_verifier')

  const appId = process.env.ZALO_APP_ID
  const appSecret = process.env.ZALO_APP_SECRET
  if (!appId || !appSecret) return fail('missing_env')

  // 1. Đổi authorization code lấy access token
  const tokenRes = await fetch('https://oauth.zaloapp.com/v4/access_token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      secret_key: appSecret,
    },
    body: new URLSearchParams({
      code,
      app_id: appId,
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
  })
  const token = (await tokenRes.json()) as ZaloTokenResponse
  if (!token.access_token) {
    return fail(`token_${token.error ?? tokenRes.status}`, `${token.error_name ?? ''} ${token.error_description ?? ''}`)
  }

  // 2. Thử lấy thông tin người dùng từ server. Zalo có thể chặn (-501) vì IP của
  //    Vercel không ở Việt Nam; khi đó trình duyệt sẽ tự lấy sau.
  let me: ZaloMeResponse = {}
  try {
    const meRes = await fetch('https://graph.zalo.me/v2.0/me?fields=id,name,picture', {
      headers: { access_token: token.access_token },
    })
    me = (await meRes.json()) as ZaloMeResponse
    if (me.error) console.warn('[zalo-login] server profile unavailable', me.error, me.message)
  } catch (err) {
    console.warn('[zalo-login] server profile fetch failed', String(err))
  }
  const hasProfile = !me.error && !!me.id

  // 3. Tạo session và quay về trang chủ
  let sessionCookie: string
  try {
    sessionCookie = await createSessionCookie({
      id: hasProfile ? me.id : undefined,
      name: hasProfile ? me.name : undefined,
      avatar: hasProfile ? me.picture?.data?.url : undefined,
      accessToken: token.access_token,
      accessTokenExp: Math.floor(Date.now() / 1000) + Number(token.expires_in ?? 3600),
    })
  } catch (err) {
    return fail('session_secret', String(err))
  }
  return redirect('/', [...clearTemp, sessionCookie])
}
