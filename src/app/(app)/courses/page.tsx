import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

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
          <h1 className="text-2xl font-bold text-gray-900">My Courses</h1>
          <p className="mt-1 text-gray-500">{courses?.length ?? 0} course{courses?.length !== 1 ? 's' : ''}</p>
        </div>
        <Link href="/courses/new"
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 transition-colors">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Course
        </Link>
      </div>

      {!courses?.length ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 py-20 text-center">
          <div className="text-5xl mb-4">📚</div>
          <h3 className="mb-2 text-lg font-semibold text-gray-900">No courses yet</h3>
          <p className="mb-6 text-sm text-gray-500 max-w-sm mx-auto">
            Upload your PDFs, lecture slides, or textbooks to create your first AI-powered course
          </p>
          <Link href="/courses/new"
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700">
            Create First Course
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map(course => {
            const progress = Math.round(((course.completed_lessons ?? 0) / Math.max(course.total_lessons ?? 1, 1)) * 100)
            const statusColors: Record<string, string> = {
              created: 'bg-blue-100 text-blue-700',
              processing: 'bg-blue-100 text-blue-700',
              outline_ready: 'bg-orange-100 text-orange-700',
              generating: 'bg-violet-100 text-violet-700',
              ready: 'bg-green-100 text-green-700',
              failed: 'bg-red-100 text-red-700',
            }
            return (
              <Link key={course.id} href={`/courses/${course.id}`}
                className="group flex flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-all">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-2xl shrink-0">📖</div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusColors[course.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {course.status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="mb-1 font-semibold text-gray-900 group-hover:text-violet-600 transition-colors line-clamp-2">
                  {course.title}
                </h3>
                {course.description && (
                  <p className="mb-3 text-sm text-gray-500 line-clamp-2">{course.description}</p>
                )}
                <div className="mt-auto space-y-2">
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>{course.total_lessons ?? 0} lessons</span>
                    <span>{progress}% complete</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-violet-500" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
