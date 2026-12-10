import { readSession } from '../_lib/session.js'

/**
 * Trả về trạng thái đăng nhập. Khi server không lấy được profile (Zalo chặn IP ngoài
 * Việt Nam), trả kèm access token còn hạn để trình duyệt tự gọi graph.zalo.me.
 */
export async function GET(request: Request): Promise<Response> {
  const session = await readSession(request)
  const headers = { 'Cache-Control': 'no-store' }
  if (!session) return Response.json({ user: null }, { headers })

  const now = Math.floor(Date.now() / 1000)
  const tokenValid = !!session.accessToken && (session.accessTokenExp ?? 0) > now
  return Response.json(
    {
      user: { id: session.id, name: session.name, avatar: session.avatar },
      zaloAccessToken: !session.name && tokenValid ? session.accessToken : undefined,
    },
    { headers },
  )
}
