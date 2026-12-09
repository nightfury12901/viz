'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function AppHeader({ user }: { user: { full_name?: string | null; email: string } | null }) {
  const pathname = usePathname()

  const getTitle = () => {
    if (pathname === '/dashboard') return 'Dashboard'
    if (pathname.startsWith('/courses/new')) return 'New Course'
    if (pathname.startsWith('/courses')) return 'Courses'
    if (pathname.startsWith('/flashcards')) return 'Flashcards'
    if (pathname.startsWith('/doubt-solver')) return 'Doubt Solver'
    if (pathname.startsWith('/settings')) return 'Settings'
    return 'Learnify'
  }

  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-100 bg-white px-6">
      <div className="flex items-center gap-4">
        {/* Mobile menu button */}
        <button className="lg:hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h1 className="text-lg font-semibold text-gray-900">{getTitle()}</h1>
      </div>

      <div className="flex items-center gap-4">
        <Link href="/courses/new"
          className="hidden sm:flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Course
        </Link>

        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">
          {(user?.full_name ?? user?.email ?? 'U')[0].toUpperCase()}
        </div>
      </div>
    </header>
  )
}
