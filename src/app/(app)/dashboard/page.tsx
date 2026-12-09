import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { formatRelativeTime } from '@/lib/utils'
import type { Course } from '@/types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: courses }, { data: progressData }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('courses').select('*').eq('user_id', user.id).order('updated_at', { ascending: false }),
    supabase.from('lesson_progress').select('*').eq('user_id', user.id)
  ])

  const totalCompleted = progressData?.filter(p => p.completed).length ?? 0
  const firstName = profile?.full_name?.split(' ')[0] ?? 'there'
  const inProgressCourse = courses?.find(c => c.status === 'ready' && (c.completed_lessons ?? 0) < (c.total_lessons ?? 1))

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome back, {firstName}! 👋</h1>
        <p className="mt-1 text-gray-500">Here's your learning overview</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Courses', value: courses?.length ?? 0, icon: '📚', color: 'violet' },
          { label: 'Lessons Completed', value: totalCompleted, icon: '✅', color: 'green' },
          { label: 'In Progress', value: courses?.filter(c => c.status === 'generating' || c.status === 'ready').length ?? 0, icon: '🔄', color: 'blue' },
          { label: 'Flashcards Due', value: 0, icon: '🧠', color: 'orange' },
        ].map(stat => (
          <div key={stat.label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-3 text-2xl">{stat.icon}</div>
            <div className="text-3xl font-bold text-gray-900">{stat.value}</div>
            <div className="mt-1 text-sm text-gray-500">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Continue Learning */}
      {inProgressCourse && (
        <div>
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Continue Learning</h2>
          <Link href={`/courses/${inProgressCourse.id}`}
            className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-2xl">
              📖
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 truncate">{inProgressCourse.title}</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 flex-1 rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-violet-500 transition-all"
                    style={{ width: `${Math.round(((inProgressCourse.completed_lessons ?? 0) / Math.max(inProgressCourse.total_lessons ?? 1, 1)) * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-gray-500 whitespace-nowrap">
                  {inProgressCourse.completed_lessons ?? 0}/{inProgressCourse.total_lessons ?? 0} lessons
                </span>
              </div>
            </div>
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      )}

      {/* My Courses */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">My Courses</h2>
          <Link href="/courses/new"
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Course
          </Link>
        </div>

        {!courses?.length ? (
          <div className="rounded-2xl border-2 border-dashed border-gray-200 py-16 text-center">
            <div className="mb-4 text-5xl">📚</div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">No courses yet</h3>
            <p className="mb-6 text-sm text-gray-500">Upload your study materials to create your first AI-powered course</p>
            <Link href="/courses/new"
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-medium text-white hover:bg-violet-700">
              Create Your First Course
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function CourseCard({ course }: { course: Course }) {
  const progress = Math.round(((course.completed_lessons ?? 0) / Math.max(course.total_lessons ?? 1, 1)) * 100)

  const statusConfig: Record<string, { label: string; color: string }> = {
    created: { label: 'Processing', color: 'bg-blue-100 text-blue-700' },
    processing: { label: 'Analyzing', color: 'bg-blue-100 text-blue-700' },
    outline_ready: { label: 'Review Outline', color: 'bg-orange-100 text-orange-700' },
    generating: { label: 'Generating', color: 'bg-violet-100 text-violet-700' },
    ready: { label: 'Ready', color: 'bg-green-100 text-green-700' },
    failed: { label: 'Failed', color: 'bg-red-100 text-red-700' },
  }

  const status = statusConfig[course.status] ?? statusConfig.created

  return (
    <Link href={`/courses/${course.id}`}
      className="group flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-all">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-2xl">
          📖
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.color}`}>
          {status.label}
        </span>
      </div>
      <h3 className="mb-1 font-semibold text-gray-900 group-hover:text-violet-600 transition-colors line-clamp-2">
        {course.title}
      </h3>
      {course.description && (
        <p className="mb-3 text-sm text-gray-500 line-clamp-2">{course.description}</p>
      )}
      <div className="mt-auto">
        <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
          <span>{course.total_lessons ?? 0} lessons</span>
          <span>{progress}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-xs text-gray-400">{formatRelativeTime(course.updated_at)}</p>
      </div>
    </Link>
  )
}
