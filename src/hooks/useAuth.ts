import { useEffect, useState } from 'react'

export interface AuthUser {
  id?: string
  name: string
  avatar?: string
}

interface MeResponse {
  user: { id?: string; name?: string; avatar?: string } | null
  zaloAccessToken?: string
}

interface ZaloProfile {
  id?: string
  name?: string
  picture?: { data?: { url?: string } }
  error?: number
}

const PROFILE_CACHE_KEY = 'zalo-profile'

function readCachedProfile(): AuthUser | null {
  try {
    const raw = localStorage.getItem(PROFILE_CACHE_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

/**
 * Zalo chỉ trả tên/avatar cho request từ IP Việt Nam, nên khi server không lấy được
 * thì trình duyệt tự gọi graph.zalo.me bằng access token server cấp.
 */
async function fetchProfileInBrowser(accessToken: string): Promise<AuthUser | null> {
  const res = await fetch('https://graph.zalo.me/v2.0/me?fields=id,name,picture', {
    headers: { access_token: accessToken },
  })
  const me = (await res.json()) as ZaloProfile
  if (me.error || !me.name) return null
  return { id: me.id, name: me.name, avatar: me.picture?.data?.url }
}

async function loadUser(): Promise<AuthUser | null> {
  const res = await fetch('/api/auth/me', { credentials: 'same-origin' })
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return null
  const data = (await res.json()) as MeResponse
  if (!data.user) {
    localStorage.removeItem(PROFILE_CACHE_KEY)
    return null
  }
  if (data.user.name) return { ...data.user, name: data.user.name }

  if (data.zaloAccessToken) {
    const profile = await fetchProfileInBrowser(data.zaloAccessToken).catch(() => null)
    if (profile) {
      localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile))
      return profile
    }
  }
  return readCachedProfile() ?? { name: 'Zalo user' }
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    loadUser()
      .catch(() => null)
      .then((u) => {
        if (!cancelled) {
          setUser(u)
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { user, loading }
}
