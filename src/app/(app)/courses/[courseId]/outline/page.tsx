'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { ChapterOutline } from '@/types'

export default function OutlinePage({ params }: { params: { courseId: string } }) {
  const [outline, setOutline] = useState<ChapterOutline[]>([])
  const [courseTitle, setCourseTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [approving, setApproving] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: course } = await supabase.from('courses').select('*').eq('id', params.courseId).single()
      if (!course) return

      setCourseTitle(course.title)

      const { data: chapters } = await supabase
        .from('chapters')
        .select('*, lessons(*)')
        .eq('course_id', params.courseId)
        .order('position')

      if (chapters) {
        setOutline(chapters.map(ch => ({
          id: ch.id,
          title: ch.title,
          description: ch.description,
          selected: true,
          lessons: (ch.lessons ?? []).map((l: any) => ({
            id: l.id,
            title: l.title,
            description: l.description,
            estimated_duration: l.duration || 180,
            selected: true
          }))
        })))
      }
      setLoading(false)
    }
    load()
  }, [params.courseId, supabase])

  const toggleChapter = (id: string) => {
    setOutline(prev => prev.map(ch =>
      ch.id === id ? { ...ch, selected: !ch.selected, lessons: ch.lessons.map(l => ({ ...l, selected: !ch.selected })) } : ch
    ))
  }

  const toggleLesson = (chapterId: string, lessonId: string) => {
    setOutline(prev => prev.map(ch =>
      ch.id === chapterId ? {
        ...ch,
        lessons: ch.lessons.map(l => l.id === lessonId ? { ...l, selected: !l.selected } : l)
      } : ch
    ))
  }

  const handleApprove = async () => {
    setApproving(true)

    // Update course status to generating
    await supabase.from('courses').update({ status: 'generating' }).eq('id', params.courseId)

    // Delete unselected lessons
    for (const ch of outline) {
      for (const l of ch.lessons) {
        if (!l.selected) {
          await supabase.from('lessons').delete().eq('id', l.id)
        }
      }
      if (!ch.selected) {
        await supabase.from('chapters').delete().eq('id', ch.id)
      }
    }

    // Trigger generation
    await fetch('/api/courses/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId: params.courseId })
    })

    router.push(`/courses/${params.courseId}`)
  }

  const selectedLessons = outline.reduce((acc, ch) => acc + ch.lessons.filter(l => l.selected).length, 0)
  const estimatedTime = Math.ceil(selectedLessons * 3) // 3 min avg

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Review Course Outline</h1>
        <p className="mt-1 text-gray-500">AI has identified {outline.length} chapters in <strong>{courseTitle}</strong>. Review and customize before generating.</p>
      </div>

      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
        <strong>✏️ Customize your course:</strong> Deselect topics you don't need. Rename chapters or lessons by clicking on them. Reorder by dragging.
      </div>

      <div className="space-y-4">
        {outline.map((chapter, ci) => (
          <div key={chapter.id} className={`rounded-2xl border bg-white shadow-sm overflow-hidden transition-opacity ${chapter.selected ? 'border-gray-100 opacity-100' : 'border-dashed border-gray-200 opacity-50'}`}>
            <div className="flex items-center gap-3 p-4 border-b border-gray-100">
              <input
                type="checkbox"
                checked={chapter.selected}
                onChange={() => toggleChapter(chapter.id)}
                className="h-4 w-4 rounded text-violet-600 accent-violet-600"
              />
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                {ci + 1}
              </div>
              <input
                type="text"
                value={chapter.title}
                onChange={e => setOutline(prev => prev.map(ch => ch.id === chapter.id ? { ...ch, title: e.target.value } : ch))}
                className="flex-1 bg-transparent text-sm font-semibold text-gray-900 outline-none focus:ring-0 border-b border-transparent focus:border-violet-300"
              />
              <span className="text-xs text-gray-400">{chapter.lessons.filter(l => l.selected).length} lessons</span>
            </div>

            <div className="divide-y divide-gray-50">
              {chapter.lessons.map((lesson, li) => (
                <div key={lesson.id} className={`flex items-center gap-3 px-4 py-3 ${!lesson.selected ? 'opacity-40' : ''}`}>
                  <div className="pl-6">
                    <input
                      type="checkbox"
                      checked={lesson.selected}
                      onChange={() => toggleLesson(chapter.id, lesson.id)}
                      className="h-4 w-4 rounded text-violet-600 accent-violet-600"
                    />
                  </div>
                  <span className="text-xs text-gray-400 w-5">{li + 1}.</span>
                  <input
                    type="text"
                    value={lesson.title}
                    onChange={e => setOutline(prev => prev.map(ch =>
                      ch.id === chapter.id ? { ...ch, lessons: ch.lessons.map(l => l.id === lesson.id ? { ...l, title: e.target.value } : l) } : ch
                    ))}
                    className="flex-1 bg-transparent text-sm text-gray-700 outline-none border-b border-transparent focus:border-violet-300"
                  />
                  <span className="text-xs text-gray-400 shrink-0">~{Math.round((lesson.estimated_duration ?? 180) / 60)}min</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer summary */}
      <div className="sticky bottom-0 rounded-2xl border border-gray-100 bg-white p-5 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            <strong className="text-gray-900">{selectedLessons} lessons</strong> selected · ~{estimatedTime} minutes of content
          </div>
          <button
            onClick={handleApprove}
            disabled={approving || selectedLessons === 0}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700 transition-colors disabled:opacity-60">
            {approving ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Generating…
              </>
            ) : (
              <>✨ Generate {selectedLessons} Lessons</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
