import { SignJWT, jwtVerify } from 'jose'

export interface SessionUser {
  id: string
  name: string
  avatar?: string
}

const SESSION_COOKIE = 'session'
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 ngày

function sessionKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET phải có ít nhất 32 ký tự')
  }
  return new TextEncoder().encode(secret)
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

export async function createSessionCookie(user: SessionUser): Promise<string> {
  const token = await new SignJWT({ name: user.name, avatar: user.avatar })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(sessionKey())
  return serializeCookie(SESSION_COOKIE, token, SESSION_MAX_AGE)
}

export function clearSessionCookie(): string {
  return serializeCookie(SESSION_COOKIE, '', 0)
}

export async function readSession(request: Request): Promise<SessionUser | null> {
  const token = getCookie(request, SESSION_COOKIE)
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, sessionKey())
    if (!payload.sub) return null
    return {
      id: payload.sub,
      name: String(payload.name ?? ''),
      avatar: typeof payload.avatar === 'string' ? payload.avatar : undefined,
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
