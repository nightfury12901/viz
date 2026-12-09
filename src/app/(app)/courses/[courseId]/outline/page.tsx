'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { ArrowLeft, Sparkles, Loader2 } from 'lucide-react'
import type { ChapterOutline } from '@/types'

export default function OutlinePage() {
  const { courseId } = useParams<{ courseId: string }>()
  const [outline, setOutline] = useState<ChapterOutline[]>([])
  const [courseTitle, setCourseTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [approving, setApproving] = useState(false)
  const [reprocessing, setReprocessing] = useState(false)
  const [reprocessError, setReprocessError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: course } = await supabase.from('courses').select('*').eq('id', courseId).single()
      if (!course) return

      setCourseTitle(course.title)

      const { data: chapters } = await supabase
        .from('chapters')
        .select('*, lessons(*)')
        .eq('course_id', courseId)
        .order('position')

      if (chapters) {
        setOutline(
          chapters.map(ch => ({
            id: ch.id,
            title: ch.title,
            description: ch.description,
            selected: true,
            lessons: (ch.lessons ?? []).map((l: any) => ({
              id: l.id,
              title: l.title,
              description: l.description,
              estimated_duration: l.duration || 180,
              selected: true,
            })),
          }))
        )
      }
      setLoading(false)
    }
    load()
  }, [courseId, supabase])

  const toggleChapter = (id: string) => {
    setOutline(prev =>
      prev.map(ch =>
        ch.id === id
          ? { ...ch, selected: !ch.selected, lessons: ch.lessons.map(l => ({ ...l, selected: !ch.selected })) }
          : ch
      )
    )
  }

  const toggleLesson = (chapterId: string, lessonId: string) => {
    setOutline(prev =>
      prev.map(ch =>
        ch.id === chapterId
          ? {
              ...ch,
              lessons: ch.lessons.map(l => (l.id === lessonId ? { ...l, selected: !l.selected } : l)),
            }
          : ch
      )
    )
  }

  const handleApprove = async () => {
    setApproving(true)

    await supabase.from('courses').update({ status: 'generating' }).eq('id', courseId)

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

    await fetch('/api/courses/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId }),
    })

    router.push(`/courses/${courseId}`)
  }

  const handleRetryDetection = async () => {
    setReprocessing(true)
    setReprocessError('')
    try {
      const response = await fetch('/api/courses/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Could not re-read these sources.')
      router.push(`/courses/${courseId}/processing`)
    } catch (error) {
      setReprocessError(error instanceof Error ? error.message : 'Could not re-read these sources.')
      setReprocessing(false)
    }
  }

  const selectedLessons = outline.reduce((acc, ch) => acc + ch.lessons.filter(l => l.selected).length, 0)
  const estimatedTime = Math.ceil(selectedLessons * 3)

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#1a73e8]" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-20">
      <div className="flex items-center gap-3">
        <Link
          href={`/courses/${courseId}`}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e1e5ea] bg-white text-[#444746] hover:bg-[#f0f4f9]">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-normal text-[#1f1f1f]">Review notebook outline</h1>
          <p className="text-sm text-[#5f6368]">
            {outline.length} chapters detected in <strong className="font-medium text-[#1f1f1f]">{courseTitle}</strong>. Uncheck or rename any topic.
          </p>
        </div>
      </div>

      {outline.length === 0 && (
        <div className="rounded-2xl border border-[#f9ab00]/40 bg-[#fef7e0]/60 p-6">
          <h2 className="text-sm font-semibold text-[#1f1f1f]">No chapters were detected</h2>
          <p className="mt-1 text-sm text-[#5f6368]">The source may be scanned or have a sparse text layer. Scan it again with OCR to recover the chapter topics.</p>
          {reprocessError && <p role="alert" className="mt-3 text-sm text-[#c5221f]">{reprocessError}</p>}
          <button onClick={handleRetryDetection} disabled={reprocessing} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#1a73e8] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            {reprocessing ? <><Loader2 className="h-4 w-4 animate-spin" />Scanning sources…</> : <><Sparkles className="h-4 w-4" />Scan again with OCR</>}
          </button>
        </div>
      )}

      <div className="space-y-4">
        {outline.map((chapter, ci) => (
          <div
            key={chapter.id}
            className={`rounded-2xl border bg-white overflow-hidden transition-opacity ${
              chapter.selected ? 'border-[#e1e5ea] opacity-100' : 'border-dashed border-[#c7d0db] opacity-55'
            }`}>
            <div className="flex items-center gap-3 border-b border-[#f0f4f9] bg-[#f8fafd] px-4 py-3.5">
              <input
                type="checkbox"
                checked={chapter.selected}
                onChange={() => toggleChapter(chapter.id)}
                className="h-4 w-4 rounded accent-[#1a73e8]"
              />
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e8f0fe] text-xs font-semibold text-[#1a73e8]">
                {ci + 1}
              </span>
              <input
                type="text"
                value={chapter.title}
                onChange={e =>
                  setOutline(prev => prev.map(ch => (ch.id === chapter.id ? { ...ch, title: e.target.value } : ch)))
                }
                className="flex-1 bg-transparent text-sm font-medium text-[#1f1f1f] outline-none border-b border-transparent focus:border-[#1a73e8]"
              />
              <span className="text-xs text-[#5f6368]">{chapter.lessons.filter(l => l.selected).length} lessons</span>
            </div>

            <div className="divide-y divide-[#f0f4f9]">
              {chapter.lessons.map((lesson, li) => (
                <div key={lesson.id} className={`flex items-center gap-3 px-4 py-3 ${!lesson.selected ? 'opacity-40' : ''}`}>
                  <div className="pl-5">
                    <input
                      type="checkbox"
                      checked={lesson.selected}
                      onChange={() => toggleLesson(chapter.id, lesson.id)}
                      className="h-4 w-4 rounded accent-[#1a73e8]"
                    />
                  </div>
                  <span className="w-5 text-xs text-[#80868b]">{li + 1}.</span>
                  <input
                    type="text"
                    value={lesson.title}
                    onChange={e =>
                      setOutline(prev =>
                        prev.map(ch =>
                          ch.id === chapter.id
                            ? { ...ch, lessons: ch.lessons.map(l => (l.id === lesson.id ? { ...l, title: e.target.value } : l)) }
                            : ch
                        )
                      )
                    }
                    className="flex-1 bg-transparent text-sm text-[#444746] outline-none border-b border-transparent focus:border-[#1a73e8]"
                  />
                  <span className="shrink-0 text-xs text-[#80868b]">~{Math.round((lesson.estimated_duration ?? 180) / 60)} min</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom sticky bar */}
      <div className="sticky bottom-4 rounded-2xl border border-[#e1e5ea] bg-white/95 backdrop-blur-sm p-4 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[#5f6368]">
            <strong className="font-medium text-[#1f1f1f]">{selectedLessons} lessons</strong> selected · ~{estimatedTime} min total
          </div>
          <button
            onClick={handleApprove}
            disabled={approving || selectedLessons === 0}
            className="inline-flex items-center gap-2 rounded-full bg-[#1a73e8] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1557b0] transition-colors disabled:opacity-50">
            {approving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Starting generation…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate {selectedLessons} lessons
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
