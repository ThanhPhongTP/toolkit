import { readSession } from '../_lib/session.js'

export async function GET(request: Request): Promise<Response> {
  const user = await readSession(request)
  return Response.json({ user }, { headers: { 'Cache-Control': 'no-store' } })
}
