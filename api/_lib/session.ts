import { createHash } from 'node:crypto'
import { EncryptJWT, jwtDecrypt } from 'jose'

/**
 * Zalo chặn trả thông tin cá nhân (tên, avatar) cho request từ IP ngoài Việt Nam,
 * mà Vercel Functions không có region ở Việt Nam. Vì vậy session chỉ chắc chắn có
 * Zalo access token; tên/avatar được trình duyệt người dùng tự lấy từ graph.zalo.me.
 * Session được mã hoá (JWE) vì có chứa access token.
 */
export interface Session {
  /** Zalo user id nếu server lấy được, ngược lại để trống */
  id?: string
  name?: string
  avatar?: string
  /** Zalo access token (sống ~1 giờ) */
  accessToken?: string
  /** Thời điểm hết hạn của accessToken (epoch giây) */
  accessTokenExp?: number
}

const SESSION_COOKIE = 'session'
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 ngày

function sessionKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET phải có ít nhất 32 ký tự')
  }
  return createHash('sha256').update(secret).digest()
}

export function getCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') ?? ''
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return undefined
}

export function serializeCookie(name: string, value: string, maxAge: number): string {
  const secure = process.env.VERCEL_ENV ? '; Secure' : ''
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

export async function createSessionCookie(session: Session): Promise<string> {
  const token = await new EncryptJWT({ ...session })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .encrypt(sessionKey())
  return serializeCookie(SESSION_COOKIE, token, SESSION_MAX_AGE)
}

export function clearSessionCookie(): string {
  return serializeCookie(SESSION_COOKIE, '', 0)
}

export async function readSession(request: Request): Promise<Session | null> {
  const token = getCookie(request, SESSION_COOKIE)
  if (!token) return null
  try {
    const { payload } = await jwtDecrypt(token, sessionKey())
    const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined)
    return {
      id: str(payload.id),
      name: str(payload.name),
      avatar: str(payload.avatar),
      accessToken: str(payload.accessToken),
      accessTokenExp: typeof payload.accessTokenExp === 'number' ? payload.accessTokenExp : undefined,
    }
  } catch {
    return null
  }
}

export function redirect(location: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' })
  for (const c of cookies) headers.append('Set-Cookie', c)
  return new Response(null, { status: 302, headers })
}
