import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { formatRelativeTime } from '@/lib/utils'
import { Plus, Sparkles, Clock } from 'lucide-react'

export const instant = false

const NOTEBOOK_THEMES = [
  { bg: 'bg-[#e8f0fe]', icon: '📘' },
  { bg: 'bg-[#fef7e0]', icon: '📒' },
  { bg: 'bg-[#e6f4ea]', icon: '📗' },
  { bg: 'bg-[#fce8e6]', icon: '📕' },
  { bg: 'bg-[#f3e8fd]', icon: '📓' },
]

export default async function CoursesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: courses } = await supabase
    .from('courses')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-normal text-[#1f1f1f]">My notebooks</h1>
          <p className="mt-1 text-sm text-[#5f6368]">{courses?.length ?? 0} notebook{courses?.length !== 1 ? 's' : ''}</p>
        </div>
        <Link
          href="/courses/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1557b0] transition-colors">
          <Plus className="h-4 w-4" />
          New notebook
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/courses/new"
          className="group flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#c7d0db] bg-white/70 p-6 text-center hover:border-[#1a73e8] hover:bg-[#e8f0fe]/40 transition-all">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#e8f0fe] text-[#1a73e8] group-hover:scale-105 transition-transform">
            <Plus className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-[#1f1f1f]">Create new notebook</p>
          <p className="mt-1 text-xs text-[#5f6368]">Upload PDFs, slides, or notes</p>
        </Link>

        {courses?.map((course, idx) => {
          const theme = NOTEBOOK_THEMES[idx % NOTEBOOK_THEMES.length]
          const progress = Math.round(((course.completed_lessons ?? 0) / Math.max(course.total_lessons ?? 1, 1)) * 100)
          const statusColors: Record<string, string> = {
            created: 'bg-[#e8f0fe] text-[#1a73e8]',
            processing: 'bg-[#e8f0fe] text-[#1a73e8]',
            outline_ready: 'bg-[#fef7e0] text-[#b06000]',
            generating: 'bg-[#f3e8fd] text-[#7627bb]',
            ready: 'bg-[#e6f4ea] text-[#137333]',
            failed: 'bg-[#fce8e6] text-[#c5221f]',
          }
          return (
            <Link
              key={course.id}
              href={`/courses/${course.id}`}
              className="group flex min-h-[190px] flex-col rounded-2xl border border-[#e1e5ea] bg-white p-5 hover:border-[#c2d4f8] hover:shadow-xs transition-all">
              <div className="mb-4 flex items-start justify-between gap-2">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${theme.bg} text-xl shrink-0`}>
                  {theme.icon}
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${statusColors[course.status] ?? 'bg-[#f0f4f9] text-[#5f6368]'}`}>
                  {course.status.replace('_', ' ')}
                </span>
              </div>
              <h3 className="text-base font-medium text-[#1f1f1f] group-hover:text-[#1a73e8] transition-colors line-clamp-2">
                {course.title}
              </h3>
              {course.description && (
                <p className="mt-1 text-xs text-[#5f6368] line-clamp-2">{course.description}</p>
              )}
              <div className="mt-auto pt-4 space-y-1.5">
                <div className="flex justify-between text-xs text-[#5f6368]">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-[#1a73e8]" />
                    {course.total_lessons ?? 0} lessons
                  </span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1 w-full rounded-full bg-[#f0f4f9]">
                  <div className="h-full rounded-full bg-[#1a73e8]" style={{ width: `${progress}%` }} />
                </div>
                <p className="pt-1 flex items-center gap-1 text-[11px] text-[#80868b]">
                  <Clock className="h-3 w-3" />
                  {formatRelativeTime(course.updated_at)}
                </p>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
