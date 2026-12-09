'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { BookOpen, Brain, MessageSquare, Plus, Settings, LogOut, Menu, X } from 'lucide-react'

export function AppHeader({ user }: { user: { full_name?: string | null; email: string } | null }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const navItems = [
    { label: 'Notebooks', href: '/dashboard', icon: BookOpen, match: ['/dashboard', '/courses'] },
    { label: 'Flashcards', href: '/flashcards', icon: Brain, match: ['/flashcards'] },
    { label: 'Ask AI', href: '/doubt-solver', icon: MessageSquare, match: ['/doubt-solver'] },
  ]

  const initial = (user?.full_name ?? user?.email ?? 'U')[0].toUpperCase()
  const isNotebookWorkspace = /^\/courses\/[^/]+$/.test(pathname)

  if (isNotebookWorkspace) return null

  return (
    <header className="sticky top-0 z-40 border-b border-[#e1e5ea] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6">
        {/* Left: Brand + Primary Tabs */}
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1a73e8] text-white shadow-xs">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <span className="text-lg font-medium tracking-tight text-[#1f1f1f]">
              Learnify
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map(item => {
              const Icon = item.icon
              const isActive = item.match.some(m => pathname === m || pathname.startsWith(m + '/'))
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#e8f0fe] text-[#1a73e8]'
                      : 'text-[#444746] hover:bg-[#f0f4f9] hover:text-[#1f1f1f]'
                  }`}>
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Right: Create + Settings + Avatar */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/courses/new"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1557b0] transition-colors">
            <Plus className="h-4 w-4" />
            New notebook
          </Link>

          <Link
            href="/settings"
            title="Settings"
            className={`hidden sm:flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              pathname.startsWith('/settings')
                ? 'bg-[#e8f0fe] text-[#1a73e8]'
                : 'text-[#444746] hover:bg-[#f0f4f9]'
            }`}>
            <Settings className="h-4.5 w-4.5" />
          </Link>

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f0fe] text-sm font-semibold text-[#1a73e8] hover:ring-2 hover:ring-[#d2e3fc] transition-all"
              aria-label="Account menu">
              {initial}
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-[#e1e5ea] bg-white p-2 shadow-lg">
                  <div className="border-b border-[#f0f4f9] px-3 py-2.5">
                    <p className="truncate text-sm font-medium text-[#1f1f1f]">{user?.full_name ?? 'Student'}</p>
                    <p className="truncate text-xs text-[#5f6368]">{user?.email}</p>
                  </div>
                  <Link
                    href="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#444746] hover:bg-[#f0f4f9]">
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-[#444746] hover:bg-[#f0f4f9]">
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#444746] hover:bg-[#f0f4f9] md:hidden"
            aria-label="Toggle navigation">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-[#e1e5ea] bg-white px-4 py-3 md:hidden space-y-1">
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = item.match.some(m => pathname === m || pathname.startsWith(m + '/'))
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                  isActive ? 'bg-[#e8f0fe] text-[#1a73e8]' : 'text-[#444746] hover:bg-[#f0f4f9]'
                }`}>
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
          <Link
            href="/courses/new"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 rounded-xl bg-[#1a73e8] px-3 py-2.5 text-sm font-medium text-white">
            <Plus className="h-4 w-4" />
            New notebook
          </Link>
        </div>
      )}
    </header>
  )
}
