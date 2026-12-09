import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { formatRelativeTime } from '@/lib/utils'
import { Plus, BookOpen, ArrowRight, Sparkles, CheckCircle2, Clock } from 'lucide-react'
import type { Course } from '@/types'

export const instant = false

const NOTEBOOK_THEMES = [
  { bg: 'bg-[#e8f0fe]', icon: '📘' },
  { bg: 'bg-[#fef7e0]', icon: '📒' },
  { bg: 'bg-[#e6f4ea]', icon: '📗' },
  { bg: 'bg-[#fce8e6]', icon: '📕' },
  { bg: 'bg-[#f3e8fd]', icon: '📓' },
]

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: courses }, { data: progressData }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('courses').select('*').eq('user_id', user.id).order('updated_at', { ascending: false }),
    supabase.from('lesson_progress').select('*').eq('user_id', user.id),
  ])

  const totalCompleted = progressData?.filter(p => p.completed).length ?? 0
  const firstName = profile?.full_name?.split(' ')[0] ?? 'there'
  const recentCourse = courses?.find(c => c.status === 'ready' || c.status === 'generating')

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Calm NotebookLM Welcome Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-normal tracking-tight text-[#1f1f1f]">
            Welcome back, <span className="font-medium">{firstName}</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5f6368]">
            Turn your PDFs, lecture slides, and notes into interactive visual notebooks.
          </p>
        </div>

        {/* Minimal stats pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e1e5ea] bg-white px-3.5 py-1.5 text-xs font-medium text-[#444746]">
            <BookOpen className="h-3.5 w-3.5 text-[#1a73e8]" />
            {courses?.length ?? 0} notebooks
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e1e5ea] bg-white px-3.5 py-1.5 text-xs font-medium text-[#444746]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#1e8e3e]" />
            {totalCompleted} lessons done
          </span>
        </div>
      </div>

      {/* Continue Learning Banner */}
      {recentCourse && (
        <Link
          href={`/courses/${recentCourse.id}`}
          className="group flex items-center justify-between gap-4 rounded-2xl border border-[#e1e5ea] bg-white p-4 sm:p-5 hover:border-[#c2d4f8] hover:shadow-xs transition-all">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e8f0fe] text-xl">
              ✨
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#1a73e8]">Continue studying</p>
              <p className="truncate text-base font-medium text-[#1f1f1f]">{recentCourse.title}</p>
              <p className="text-xs text-[#5f6368] mt-0.5">
                {recentCourse.completed_lessons ?? 0} of {recentCourse.total_lessons ?? 0} visual lessons ready
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#f0f4f9] px-4 py-2 text-xs font-medium text-[#1f1f1f] group-hover:bg-[#e8f0fe] group-hover:text-[#1a73e8] transition-colors">
            Open notebook
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      )}

      {/* My Notebooks Grid */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-medium text-[#1f1f1f]">My notebooks</h2>
          <Link
            href="/courses"
            className="text-sm font-medium text-[#1a73e8] hover:underline">
            View all
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Create New Notebook Card (NotebookLM signature card) */}
          <Link
            href="/courses/new"
            className="group flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#c7d0db] bg-white/70 p-6 text-center hover:border-[#1a73e8] hover:bg-[#e8f0fe]/40 transition-all">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#e8f0fe] text-[#1a73e8] group-hover:scale-105 transition-transform">
              <Plus className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-[#1f1f1f]">Create new notebook</p>
            <p className="mt-1 text-xs text-[#5f6368]">Upload PDF, PPTX, DOCX or EPUB</p>
          </Link>

          {courses?.map((course, idx) => (
            <NotebookCard key={course.id} course={course} theme={NOTEBOOK_THEMES[idx % NOTEBOOK_THEMES.length]} />
          ))}
        </div>
      </div>
    </div>
  )
}

function NotebookCard({ course, theme }: { course: Course; theme: { bg: string; icon: string } }) {
  const total = course.total_lessons ?? 0
  const completed = course.completed_lessons ?? 0
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0

  const statusConfig: Record<string, { label: string; color: string }> = {
    created: { label: 'Setting up', color: 'bg-[#e8f0fe] text-[#1a73e8]' },
    processing: { label: 'Reading sources', color: 'bg-[#e8f0fe] text-[#1a73e8]' },
    outline_ready: { label: 'Review outline', color: 'bg-[#fef7e0] text-[#b06000]' },
    generating: { label: 'Creating lessons', color: 'bg-[#f3e8fd] text-[#7627bb]' },
    ready: { label: 'Ready', color: 'bg-[#e6f4ea] text-[#137333]' },
    failed: { label: 'Needs attention', color: 'bg-[#fce8e6] text-[#c5221f]' },
  }

  const status = statusConfig[course.status] ?? statusConfig.created

  return (
    <Link
      href={`/courses/${course.id}`}
      className="group flex min-h-[190px] flex-col rounded-2xl border border-[#e1e5ea] bg-white p-5 hover:border-[#c2d4f8] hover:shadow-xs transition-all">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${theme.bg} text-xl`}>
          {theme.icon}
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${status.color}`}>
          {status.label}
        </span>
      </div>

      <h3 className="text-base font-medium text-[#1f1f1f] group-hover:text-[#1a73e8] transition-colors line-clamp-2">
        {course.title}
      </h3>
      {course.description && (
        <p className="mt-1 text-xs text-[#5f6368] line-clamp-2">{course.description}</p>
      )}

      <div className="mt-auto pt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs text-[#5f6368]">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-[#1a73e8]" />
            {total} lessons
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-[#f0f4f9]">
          <div className="h-full rounded-full bg-[#1a73e8] transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2.5 flex items-center gap-1 text-[11px] text-[#80868b]">
          <Clock className="h-3 w-3" />
          Updated {formatRelativeTime(course.updated_at)}
        </p>
      </div>
    </Link>
  )
}
