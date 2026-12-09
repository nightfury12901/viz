'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { BookOpen } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/dashboard')
      router.refresh()
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8fafd] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-7 text-center">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1a73e8] text-white">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <span className="text-xl font-medium text-[#1f1f1f]">Learnify</span>
          </Link>
          <h1 className="text-2xl font-normal text-[#1f1f1f]">Sign in to your notebooks</h1>
          <p className="mt-1.5 text-sm text-[#5f6368]">Welcome back</p>
        </div>

        <div className="rounded-3xl border border-[#e1e5ea] bg-white p-7">
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-[#fce8e6] px-3.5 py-2.5 text-xs text-[#c5221f]">
                {error}
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#444746]">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full rounded-xl border border-[#e1e5ea] bg-[#f8fafd] px-4 py-3 text-sm text-[#1f1f1f] outline-none focus:border-[#1a73e8] focus:bg-white transition-all"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#444746]">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full rounded-xl border border-[#e1e5ea] bg-[#f8fafd] px-4 py-3 text-sm text-[#1f1f1f] outline-none focus:border-[#1a73e8] focus:bg-white transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#1a73e8] py-3 text-sm font-medium text-white hover:bg-[#1557b0] transition-colors disabled:opacity-60">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-[#5f6368]">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-medium text-[#1a73e8] hover:underline">
            Create one free
          </Link>
        </p>
      </div>
    </div>
  )
}
