import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import type { Chapter, Lesson } from '@/types'

export default async function CourseDetailPage({ params }: { params: { courseId: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: course } = await supabase.from('courses').select('*').eq('id', params.courseId).eq('user_id', user.id).single()
  if (!course) notFound()

  const { data: chapters } = await supabase.from('chapters').select('*, lessons(*)').eq('course_id', course.id).order('position')
  const { data: documents } = await supabase.from('documents').select('*').eq('course_id', course.id)

  const totalLessons = chapters?.reduce((acc, ch) => acc + (ch.lessons?.length ?? 0), 0) ?? 0
  const completedLessons = course.completed_lessons ?? 0
  const progress = Math.round((completedLessons / Math.max(totalLessons, 1)) * 100)

  const statusConfig: Record<string, { label: string; description: string; color: string }> = {
    created: { label: 'Setting up', description: 'Your course is being initialized', color: 'text-blue-600' },
    processing: { label: 'Analyzing Documents', description: 'AI is reading and understanding your materials', color: 'text-blue-600' },
    outline_ready: { label: 'Review Outline', description: 'Your course outline is ready for review', color: 'text-orange-600' },
    generating: { label: 'Generating Lessons', description: 'Creating animated video lessons', color: 'text-violet-600' },
    ready: { label: 'Ready to Learn', description: 'All lessons are available', color: 'text-green-600' },
    failed: { label: 'Processing Failed', description: 'Something went wrong. Please try again.', color: 'text-red-600' },
  }

  const status = statusConfig[course.status] ?? statusConfig.created

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Course header */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="mb-2 flex items-center gap-2">
              <span className={`text-sm font-medium ${status.color}`}>● {status.label}</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{course.title}</h1>
            {course.description && <p className="mt-2 text-gray-500">{course.description}</p>}
          </div>
          {course.status === 'outline_ready' && (
            <Link href={`/courses/${course.id}/outline`}
              className="shrink-0 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 transition-colors">
              Review Outline
            </Link>
          )}
        </div>

        {course.status === 'ready' && (
          <div className="mt-5">
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="text-gray-600">{completedLessons} of {totalLessons} lessons completed</span>
              <span className="font-medium text-gray-900">{progress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {(course.status === 'processing' || course.status === 'creating') && (
          <div className="mt-4 flex items-center gap-3 text-sm text-gray-500">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
            {status.description}
          </div>
        )}
      </div>

      {/* Documents */}
      {documents && documents.length > 0 && (
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-semibold text-gray-900">Source Documents</h2>
          <div className="space-y-2">
            {documents.map(doc => (
              <div key={doc.id} className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-gray-200 text-xs font-medium text-gray-500 uppercase">
                  {doc.file_type}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{doc.filename}</p>
                  {doc.page_count && <p className="text-xs text-gray-500">{doc.page_count} pages</p>}
                </div>
                <StatusBadge status={doc.processing_status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chapters & Lessons */}
      {chapters && chapters.length > 0 ? (
        <div className="space-y-4">
          <h2 className="font-semibold text-gray-900">Course Content</h2>
          {chapters.map((chapter, ci) => (
            <div key={chapter.id} className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
              <div className="flex items-center gap-3 border-b border-gray-100 p-5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
                  {ci + 1}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{chapter.title}</h3>
                  {chapter.description && <p className="text-sm text-gray-500">{chapter.description}</p>}
                </div>
                <span className="ml-auto text-xs text-gray-400">{chapter.lessons?.length ?? 0} lessons</span>
              </div>

              <div className="divide-y divide-gray-50">
                {(chapter.lessons as Lesson[])?.sort((a, b) => a.position - b.position).map((lesson, li) => (
                  <LessonRow key={lesson.id} lesson={lesson} courseId={course.id} index={li + 1} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : course.status === 'ready' || course.status === 'generating' ? (
        <div className="rounded-2xl border border-dashed border-gray-200 p-10 text-center text-gray-400">
          No lessons yet
        </div>
      ) : null}
    </div>
  )
}

function LessonRow({ lesson, courseId, index }: { lesson: Lesson; courseId: string; index: number }) {
  const isWatchable = lesson.generation_status === 'completed'
  const isGenerating = ['queued', 'processing', 'script_generated', 'audio_generated', 'rendering'].includes(lesson.generation_status)

  const statusIcons: Record<string, React.ReactNode> = {
    queued: <span className="h-5 w-5 rounded-full border-2 border-gray-300 flex items-center justify-center text-xs text-gray-400">Q</span>,
    processing: <div className="h-4 w-4 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />,
    script_generated: <span className="text-blue-500 text-sm">📝</span>,
    audio_generated: <span className="text-blue-500 text-sm">🎙️</span>,
    rendering: <div className="h-4 w-4 animate-spin rounded-full border-2 border-orange-500 border-t-transparent status-rendering" />,
    completed: <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>,
    failed: <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  }

  const content = (
    <div className="flex items-center gap-4 p-4">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-500">
        {index}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${isWatchable ? 'text-gray-900' : 'text-gray-500'}`}>
          {lesson.title}
        </p>
        {lesson.description && (
          <p className="text-xs text-gray-400 truncate">{lesson.description}</p>
        )}
      </div>
      {lesson.duration > 0 && (
        <span className="text-xs text-gray-400 shrink-0">
          {Math.floor(lesson.duration / 60)}:{(lesson.duration % 60).toString().padStart(2, '0')}
        </span>
      )}
      <div className="shrink-0">
        {statusIcons[lesson.generation_status]}
      </div>
    </div>
  )

  return isWatchable ? (
    <Link href={`/courses/${courseId}/lessons/${lesson.id}`} className="block hover:bg-gray-50 transition-colors">
      {content}
    </Link>
  ) : (
    <div className="opacity-70">{content}</div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const configs: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-600',
    processing: 'bg-blue-100 text-blue-600',
    completed: 'bg-green-100 text-green-700',
    failed: 'bg-red-100 text-red-600',
  }
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${configs[status] ?? configs.pending}`}>
      {status}
    </span>
  )
}
