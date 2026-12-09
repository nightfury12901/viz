import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export const instant = false

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-normal text-[#1f1f1f]">Settings</h1>
        <p className="mt-1 text-sm text-[#5f6368]">Manage your account and workspace preferences</p>
      </div>

      {/* Profile */}
      <div className="rounded-2xl border border-[#e1e5ea] bg-white p-6 space-y-5">
        <h2 className="text-sm font-medium text-[#1f1f1f]">Profile</h2>

        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e8f0fe] text-xl font-semibold text-[#1a73e8]">
            {(profile?.full_name ?? user.email ?? 'U')[0].toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-[#1f1f1f]">{profile?.full_name ?? 'Student'}</p>
            <p className="text-xs text-[#5f6368]">{user.email}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#444746]">Full name</label>
            <input
              type="text"
              defaultValue={profile?.full_name ?? ''}
              readOnly
              className="w-full rounded-xl border border-[#e1e5ea] bg-[#f8fafd] px-4 py-2.5 text-sm text-[#1f1f1f] outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#444746]">Email</label>
            <input
              type="email"
              defaultValue={user.email ?? ''}
              disabled
              className="w-full rounded-xl border border-[#e1e5ea] bg-[#f0f4f9] px-4 py-2.5 text-sm text-[#5f6368] cursor-not-allowed"
            />
          </div>
        </div>
      </div>

      {/* Backend Status */}
      <div className="rounded-2xl border border-[#e1e5ea] bg-white p-6 space-y-4">
        <h2 className="text-sm font-medium text-[#1f1f1f]">Connected services</h2>
        <div className="space-y-2.5">
          {[
            { label: 'Supabase Auth & Database', value: 'Connected', pill: 'bg-[#e6f4ea] text-[#137333]' },
            { label: 'AI Provider', value: process.env.USE_MOCK_AI === 'true' ? 'Demo mode' : (process.env.AI_PROVIDER ?? 'OpenAI'), pill: 'bg-[#e8f0fe] text-[#1a73e8]' },
            { label: 'Video Rendering', value: process.env.USE_MOCK_VIDEO === 'true' ? 'Demo mode' : 'Active', pill: 'bg-[#f0f4f9] text-[#444746]' },
          ].map(item => (
            <div key={item.label} className="flex items-center justify-between rounded-xl bg-[#f8fafd] px-4 py-3">
              <span className="text-sm text-[#1f1f1f]">{item.label}</span>
              <span className={`rounded-full px-3 py-0.5 text-xs font-medium ${item.pill}`}>
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
