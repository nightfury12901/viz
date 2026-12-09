import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-gray-500">Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm space-y-5">
        <h2 className="font-semibold text-gray-900">Profile</h2>

        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-2xl font-bold text-violet-700">
            {(profile?.full_name ?? user.email ?? 'U')[0].toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-gray-900">{profile?.full_name ?? 'User'}</p>
            <p className="text-sm text-gray-500">{user.email}</p>
          </div>
        </div>

        <form className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Full Name</label>
            <input
              type="text"
              defaultValue={profile?.full_name ?? ''}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              defaultValue={user.email ?? ''}
              disabled
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm bg-gray-50 text-gray-500 cursor-not-allowed"
            />
          </div>
          <button type="submit" className="rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-violet-700">
            Save Changes
          </button>
        </form>
      </div>

      {/* API Configuration */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-gray-900">AI Configuration</h2>
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
          <strong>Demo Mode Active</strong> — Configure API keys in <code className="font-mono text-xs">.env.local</code> for production use.
        </div>

        <div className="space-y-3">
          {[
            { label: 'AI Provider', value: process.env.AI_PROVIDER ?? 'mock (demo)', status: 'demo' },
            { label: 'TTS Provider', value: process.env.TTS_PROVIDER ?? 'mock (demo)', status: 'demo' },
            { label: 'Video Generation', value: 'Mock (demo mode)', status: 'demo' },
          ].map(item => (
            <div key={item.label} className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
              <span className="text-sm font-medium text-gray-700">{item.label}</span>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">{item.value}</span>
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
                  {item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-2xl border border-red-100 bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-red-700">Danger Zone</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">Delete Account</p>
            <p className="text-xs text-gray-500">Permanently delete your account and all data</p>
          </div>
          <button className="rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
            Delete Account
          </button>
        </div>
      </div>
    </div>
  )
}
