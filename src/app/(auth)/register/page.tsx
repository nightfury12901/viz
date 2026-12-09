'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { BookOpen, Check } from 'lucide-react'

export default function RegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      setLoading(false)
      return
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      setSuccess(true)
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafd] px-4">
        <div className="w-full max-w-sm rounded-3xl border border-[#e1e5ea] bg-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#e6f4ea] text-[#137333]">
            <Check className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-medium text-[#1f1f1f]">Check your email</h2>
          <p className="mt-2 text-sm text-[#5f6368]">
            We sent a confirmation link to <strong className="text-[#1f1f1f]">{email}</strong>.
          </p>
          <Link href="/login" className="mt-6 inline-block text-xs font-medium text-[#1a73e8] hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    )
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
          <h1 className="text-2xl font-normal text-[#1f1f1f]">Create your account</h1>
          <p className="mt-1.5 text-sm text-[#5f6368]">Start building visual notebooks</p>
        </div>

        <div className="rounded-3xl border border-[#e1e5ea] bg-white p-7">
          <form onSubmit={handleRegister} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-[#fce8e6] px-3.5 py-2.5 text-xs text-[#c5221f]">{error}</div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#444746]">Full name</label>
              <input
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="Alex Johnson"
                required
                className="w-full rounded-xl border border-[#e1e5ea] bg-[#f8fafd] px-4 py-3 text-sm text-[#1f1f1f] outline-none focus:border-[#1a73e8] focus:bg-white transition-all"
              />
            </div>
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
                placeholder="Min 8 characters"
                required
                minLength={8}
                className="w-full rounded-xl border border-[#e1e5ea] bg-[#f8fafd] px-4 py-3 text-sm text-[#1f1f1f] outline-none focus:border-[#1a73e8] focus:bg-white transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#1a73e8] py-3 text-sm font-medium text-white hover:bg-[#1557b0] transition-colors disabled:opacity-60">
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
          <p className="mt-4 text-center text-[11px] text-[#5f6368]">
            By signing up you agree to our{' '}
            <Link href="/terms" className="text-[#1f1f1f] underline">Terms</Link> and{' '}
            <Link href="/privacy" className="text-[#1f1f1f] underline">Privacy Policy</Link>.
          </p>
        </div>

        <p className="mt-5 text-center text-xs text-[#5f6368]">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-[#1a73e8] hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
