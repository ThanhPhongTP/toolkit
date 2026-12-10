import { LogOut } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export function AuthButton() {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="h-7 w-24 animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800/70" />
  }

  if (!user) {
    return (
      <a
        href="/api/auth/zalo/login"
        className="flex items-center gap-1.5 rounded-lg bg-[#0068FF] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0057d6]"
      >
        <span className="flex h-4 w-4 items-center justify-center rounded bg-white text-[9px] font-black text-[#0068FF]">
          Z
        </span>
        <span className="hidden sm:inline">Đăng nhập Zalo</span>
        <span className="inline sm:hidden">Zalo</span>
      </a>
    )
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white/60 py-1 pl-1 pr-2 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-slate-900/50 dark:text-slate-300">
      {user.avatar ? (
        <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="h-6 w-6 rounded-full object-cover" />
      ) : (
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-bold text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
      )}
      <span className="hidden max-w-32 truncate sm:inline">{user.name}</span>
      <a
        href="/api/auth/logout"
        title="Đăng xuất"
        className="text-slate-400 transition-colors hover:text-rose-500"
      >
        <LogOut className="h-3.5 w-3.5" />
      </a>
    </div>
  )
}
