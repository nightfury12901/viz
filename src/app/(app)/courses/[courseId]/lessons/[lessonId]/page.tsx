'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AnimationPlayer } from '@/components/animations'
import {
  ArrowLeft, RefreshCw, MessageSquare, Sparkles, Loader2, Play, Layers,
  CheckCircle2, ChevronLeft, ChevronRight, Printer
} from 'lucide-react'
import type { Lesson, Quiz, Flashcard, RevisionNote } from '@/types'

export default function LessonPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#1a73e8]" />
        </div>
      }>
      <LessonStudioContent />
    </Suspense>
  )
}

function LessonStudioContent() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>()
  const searchParams = useSearchParams()
  const initialTab = searchParams.get('tab') === 'quiz' ? 'quiz' : 'overview'

  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [revisionNote, setRevisionNote] = useState<RevisionNote | null>(null)
  const [courseLessons, setCourseLessons] = useState<{ id: string; title: string; generation_status: string }[]>([])
  const [completed, setCompleted] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'quiz' | 'flashcards' | 'ai'>(initialTab)
  const [viewMode, setViewMode] = useState<'video' | 'interactive'>('video')
  const [aiQuestion, setAiQuestion] = useState('')
  const [aiAnswer, setAiAnswer] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [altExplanation, setAltExplanation] = useState('')
  const [altLoading, setAltLoading] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const videoRef = useRef<HTMLVideoElement>(null)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      const [
        { data: lessonData },
        { data: quizData },
        { data: flashcardData },
        { data: noteData },
        { data: chaptersData },
      ] = await Promise.all([
        supabase.from('lessons').select('*').eq('id', lessonId).single(),
        supabase.from('quizzes').select('*').eq('lesson_id', lessonId).single(),
        supabase.from('flashcards').select('*').eq('lesson_id', lessonId),
        supabase.from('revision_notes').select('*').eq('lesson_id', lessonId).single(),
        supabase.from('chapters').select('id, position, lessons(id, title, position, generation_status)').eq('course_id', courseId).order('position'),
      ])

      setLesson(lessonData)
      setQuiz(quizData)
      setFlashcards(flashcardData ?? [])
      setRevisionNote(noteData)

      const ordered = (chaptersData ?? []).flatMap((ch: any) =>
        [...(ch.lessons ?? [])].sort((a: any, b: any) => a.position - b.position)
      )
      setCourseLessons(ordered)

      if (user) {
        const { data: prog } = await supabase
          .from('lesson_progress')
          .select('completed')
          .eq('user_id', user.id)
          .eq('lesson_id', lessonId)
          .single()
        setCompleted(Boolean(prog?.completed))
      }
    }
    load()
  }, [courseId, lessonId, supabase])

  const markCompleted = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const nextVal = !completed
    setCompleted(nextVal)
    await supabase.from('lesson_progress').upsert(
      {
        user_id: user.id,
        lesson_id: lessonId,
        completed: nextVal,
        watched_seconds: lesson?.duration ?? 0,
      },
      { onConflict: 'user_id,lesson_id' }
    )
  }

  const handleAskAI = async () => {
    if (!aiQuestion.trim()) return
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: aiQuestion, courseId, lessonId }),
      })
      const data = await res.json()
      setAiAnswer(data.answer)
    } catch {
      setAiAnswer('Sorry, there was an error. Please try again.')
    } finally {
      setAiLoading(false)
    }
  }

  const handleAlternativeExplanation = async () => {
    setAltLoading(true)
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId }),
      })
      const data = await res.json()
      setAltExplanation(data.explanation)
    } catch {
      setAltExplanation('Alternative explanation unavailable. Please try again.')
    } finally {
      setAltLoading(false)
    }
  }

  if (!lesson) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#1a73e8]" />
      </div>
    )
  }

  const currentIdx = courseLessons.findIndex(l => l.id === lessonId)
  const prevLesson = currentIdx > 0 ? courseLessons[currentIdx - 1] : null
  const nextLesson = currentIdx >= 0 && currentIdx < courseLessons.length - 1 ? courseLessons[currentIdx + 1] : null
  const animScene = lesson.lesson_script?.scenes?.find(s => s.animation_component)

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/courses/${courseId}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e1e5ea] bg-white px-3.5 py-2 text-xs font-medium text-[#444746] hover:bg-[#f0f4f9] transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to notebook
          </Link>
          <h1 className="truncate text-lg font-medium text-[#1f1f1f]">{lesson.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={markCompleted}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              completed
                ? 'border-[#81c995] bg-[#e6f4ea] text-[#137333]'
                : 'border-[#e1e5ea] bg-white text-[#444746] hover:bg-[#f0f4f9]'
            }`}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            {completed ? 'Completed' : 'Mark complete'}
          </button>

          <div className="flex items-center gap-1 rounded-full border border-[#e1e5ea] bg-white p-1">
            <button
              onClick={() => setViewMode('video')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                viewMode === 'video' ? 'bg-[#e8f0fe] text-[#1a73e8]' : 'text-[#5f6368]'
              }`}>
              <Play className="h-3 w-3" />
              Video
            </button>
            <button
              onClick={() => setViewMode('interactive')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                viewMode === 'interactive' ? 'bg-[#e8f0fe] text-[#1a73e8]' : 'text-[#5f6368]'
              }`}>
              <Layers className="h-3 w-3" />
              Visual diagram
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left/Main: Video + Interactive Visual + Controls */}
        <div className="lg:col-span-7 space-y-4 print:hidden">
          {viewMode === 'video' ? (
            <div className="relative overflow-hidden rounded-2xl border border-[#e1e5ea] bg-[#1f1f1f] aspect-video">
              {lesson.generation_status === 'completed' && lesson.video_url ? (
                <video
                  ref={videoRef}
                  src={lesson.video_url}
                  className="h-full w-full object-cover"
                  controls
                  onEnded={() => { if (!completed) markCompleted() }}
                  onRateChange={e => setPlaybackSpeed((e.target as HTMLVideoElement).playbackRate)}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-white p-6 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[#8ab4f8]" />
                  <p className="text-sm font-medium capitalize">
                    {lesson.generation_status.replace('_', ' ')}…
                  </p>
                  <p className="text-xs text-white/70">Switch to &ldquo;Visual diagram&rdquo; above to explore the concept right now.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#e1e5ea] bg-white p-4">
              {animScene?.animation_component ? (
                <AnimationPlayer
                  type={animScene.animation_component}
                  props={(animScene.animation_props as Record<string, unknown>) ?? { title: lesson.title, steps: [] }}
                />
              ) : (
                <AnimationPlayer
                  type="Generic"
                  props={{
                    title: lesson.title,
                    steps: (lesson.learning_objectives ?? []).map((obj, i) => ({
                      label: `Step ${i + 1}`,
                      description: obj,
                      icon: '💡',
                    })),
                  }}
                />
              )}
            </div>
          )}

          {/* Speed & AI Helpers */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {lesson.generation_status === 'completed' && viewMode === 'video' && (
              <div className="flex items-center gap-1 rounded-full border border-[#e1e5ea] bg-white p-1">
                {[0.75, 1, 1.25, 1.5, 2].map(speed => (
                  <button
                    key={speed}
                    onClick={() => {
                      if (videoRef.current) videoRef.current.playbackRate = speed
                      setPlaybackSpeed(speed)
                    }}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                      playbackSpeed === speed ? 'bg-[#e8f0fe] text-[#1a73e8]' : 'text-[#5f6368] hover:bg-[#f0f4f9]'
                    }`}>
                    {speed}x
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-1 justify-end gap-2">
              <button
                onClick={handleAlternativeExplanation}
                disabled={altLoading}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e1e5ea] bg-white px-4 py-2 text-xs font-medium text-[#1f1f1f] hover:bg-[#f0f4f9] disabled:opacity-50">
                <RefreshCw className={`h-3.5 w-3.5 ${altLoading ? 'animate-spin' : ''}`} />
                Explain differently
              </button>
              <button
                onClick={() => setActiveTab('ai')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f0fe] px-4 py-2 text-xs font-medium text-[#1a73e8] hover:bg-[#d2e3fc]">
                <MessageSquare className="h-3.5 w-3.5" />
                Ask AI
              </button>
            </div>
          </div>

          {altExplanation && (
            <div className="rounded-2xl border border-[#d2e3fc] bg-[#e8f0fe]/40 p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#1a73e8]">
                <Sparkles className="h-3.5 w-3.5" />
                Another way to think about this
              </div>
              <p className="text-sm text-[#1f1f1f] leading-relaxed whitespace-pre-wrap">{altExplanation}</p>
            </div>
          )}

          {/* Previous / Next Lesson Controls */}
          <div className="flex items-center justify-between pt-2">
            {prevLesson && prevLesson.generation_status === 'completed' ? (
              <Link
                href={`/courses/${courseId}/lessons/${prevLesson.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e1e5ea] bg-white px-4 py-2 text-xs font-medium text-[#444746] hover:bg-[#f0f4f9]">
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous lesson
              </Link>
            ) : <span />}

            {nextLesson && nextLesson.generation_status === 'completed' ? (
              <Link
                href={`/courses/${courseId}/lessons/${nextLesson.id}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1557b0]">
                Next lesson
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>
        </div>

        {/* Right Panel: NotebookLM-style Studio Tabs */}
        <div className="lg:col-span-5 rounded-2xl border border-[#e1e5ea] bg-white overflow-hidden flex flex-col max-h-[75vh] print:col-span-12 print:max-h-none print:border-none">
          <div className="flex border-b border-[#f0f4f9] p-1.5 gap-1 bg-[#f8fafd] print:hidden">
            {([
              { id: 'overview', label: 'Guide & Notes' },
              { id: 'quiz', label: 'Quiz' },
              { id: 'flashcards', label: 'Flashcards' },
              { id: 'ai', label: 'Ask AI' },
            ] as const).map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 rounded-xl py-2 text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white text-[#1a73e8] shadow-xs border border-[#e1e5ea]'
                    : 'text-[#5f6368] hover:text-[#1f1f1f]'
                }`}>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {activeTab === 'overview' && <OverviewTab lesson={lesson} revisionNote={revisionNote} />}
            {activeTab === 'quiz' && (quiz ? <QuizTab quiz={quiz} /> : <p className="py-10 text-center text-xs text-[#5f6368]">No quiz for this lesson yet.</p>)}
            {activeTab === 'flashcards' && <FlashcardsTab flashcards={flashcards} />}
            {activeTab === 'ai' && (
              <AITab
                question={aiQuestion}
                answer={aiAnswer}
                loading={aiLoading}
                onQuestionChange={setAiQuestion}
                onAsk={handleAskAI}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function OverviewTab({ lesson, revisionNote }: { lesson: Lesson; revisionNote: RevisionNote | null }) {
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-medium text-[#1f1f1f]">{lesson.title}</h2>
          {lesson.description && <p className="mt-1 text-xs text-[#5f6368]">{lesson.description}</p>}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#e1e5ea] px-3 py-1.5 text-[11px] font-medium text-[#444746] hover:bg-[#f0f4f9] print:hidden">
          <Printer className="h-3.5 w-3.5" />
          Export PDF
        </button>
      </div>

      {lesson.learning_objectives?.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[#5f6368]">What you&apos;ll learn</h3>
          <ul className="space-y-1.5">
            {lesson.learning_objectives.map((obj, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-[#444746]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1a73e8]" />
                {obj}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(lesson.lesson_script?.key_concepts?.length ?? 0) > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[#5f6368]">Key concepts</h3>
          <div className="flex flex-wrap gap-1.5">
            {(lesson.lesson_script?.key_concepts ?? []).map((concept, i) => (
              <span key={i} className="rounded-full bg-[#e8f0fe] px-3 py-1 text-xs font-medium text-[#1a73e8]">
                {concept}
              </span>
            ))}
          </div>
        </div>
      )}

      {(lesson.lesson_script?.definitions?.length ?? 0) > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[#5f6368]">Definitions</h3>
          <div className="space-y-2">
            {(lesson.lesson_script?.definitions ?? []).map((def, i) => (
              <div key={i} className="rounded-xl bg-[#f8fafd] border border-[#f0f4f9] p-3 text-xs">
                <span className="font-semibold text-[#1f1f1f]">{def.term}:</span>{' '}
                <span className="text-[#444746]">{def.definition}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {(lesson.lesson_script?.real_world_examples?.length ?? 0) > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-[#5f6368]">Real-world examples</h3>
          <div className="space-y-2">
            {(lesson.lesson_script?.real_world_examples ?? []).map((ex, i) => (
              <div key={i} className="rounded-xl bg-[#fef7e0]/70 p-3 text-xs text-[#5f4300]">
                💡 {ex}
              </div>
            ))}
          </div>
        </div>
      )}

      {revisionNote?.content && (
        <div className="border-t border-[#f0f4f9] pt-4 space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wider text-[#5f6368]">Revision Notes</h3>
          {revisionNote.content.summary && (
            <p className="text-xs text-[#444746] leading-relaxed">{revisionNote.content.summary}</p>
          )}
          {revisionNote.content.key_points?.length > 0 && (
            <ul className="space-y-1 text-xs text-[#444746] list-disc pl-4">
              {revisionNote.content.key_points.map((kp, i) => (
                <li key={i}>{kp}</li>
              ))}
            </ul>
          )}
          {revisionNote.content.formulas?.length > 0 && (
            <div className="rounded-xl bg-[#f0f4f9] p-3 text-xs font-mono text-[#1f1f1f] space-y-1">
              {revisionNote.content.formulas.map((f, i) => <div key={i}>{f}</div>)}
            </div>
          )}
        </div>
      )}

      {(lesson.source_references?.length ?? 0) > 0 && (
        <div className="border-t border-[#f0f4f9] pt-3">
          <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-[#5f6368]">Sources</h3>
          <div className="flex flex-wrap gap-1.5">
            {lesson.source_references.map((ref, i) => (
              <span key={i} className="rounded-full bg-[#f0f4f9] px-2.5 py-0.5 text-[11px] text-[#5f6368]">
                {ref.filename}{ref.page ? ` · p.${ref.page}` : ''}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function QuizTab({ quiz }: { quiz: Quiz }) {
  const supabase = createClient()
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<number | boolean | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [score, setScore] = useState(0)
  const [skipped, setSkipped] = useState(false)
  const [savedAttempt, setSavedAttempt] = useState(false)

  useEffect(() => {
    if (current >= quiz.questions.length && !savedAttempt && !skipped) {
      setSavedAttempt(true)
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          supabase.from('quiz_attempts').insert({
            user_id: user.id,
            quiz_id: quiz.id,
            score,
            total_questions: quiz.questions.length,
            answers: [],
          })
        }
      })
    }
  }, [current, quiz.id, quiz.questions.length, savedAttempt, score, skipped, supabase])

  if (skipped) {
    return (
      <div className="py-10 text-center space-y-3">
        <p className="text-sm font-medium text-[#1f1f1f]">Quiz skipped</p>
        <p className="text-xs text-[#5f6368]">Quizzes are always optional — continue whenever you&apos;re ready.</p>
        <button onClick={() => setSkipped(false)} className="text-xs font-medium text-[#1a73e8] hover:underline">
          Take quiz anyway
        </button>
      </div>
    )
  }

  if (current >= quiz.questions.length) {
    return (
      <div className="py-8 text-center space-y-4">
        <div className="text-4xl">{score >= quiz.questions.length * 0.7 ? '🎉' : '📘'}</div>
        <h3 className="text-lg font-medium text-[#1f1f1f]">Quiz complete</h3>
        <p className="text-sm text-[#5f6368]">Score: {score} / {quiz.questions.length}</p>
        <button
          onClick={() => { setCurrent(0); setScore(0); setSelected(null); setShowResult(false); setSavedAttempt(false) }}
          className="rounded-full border border-[#e1e5ea] px-5 py-2 text-xs font-medium text-[#1f1f1f] hover:bg-[#f0f4f9]">
          Try again
        </button>
      </div>
    )
  }

  const question = quiz.questions[current]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#5f6368]">Question {current + 1} of {quiz.questions.length}</span>
        <button onClick={() => setSkipped(true)} className="text-xs font-medium text-[#5f6368] hover:text-[#1f1f1f]">
          Skip Quiz →
        </button>
      </div>

      <div className="h-1 w-full rounded-full bg-[#f0f4f9]">
        <div className="h-full rounded-full bg-[#1a73e8] transition-all" style={{ width: `${(current / quiz.questions.length) * 100}%` }} />
      </div>

      <p className="text-sm font-medium text-[#1f1f1f]">{question.question}</p>

      {question.type === 'multiple_choice' && question.options && (
        <div className="space-y-2">
          {question.options.map((opt, i) => (
            <button
              key={i}
              disabled={showResult}
              onClick={() => { setSelected(i); setShowResult(true); if (i === question.correct) setScore(s => s + 1) }}
              className={`w-full rounded-xl border p-3 text-left text-xs font-medium transition-colors ${
                !showResult ? 'border-[#e1e5ea] hover:border-[#1a73e8] hover:bg-[#e8f0fe]/40 text-[#1f1f1f]' :
                i === question.correct ? 'border-[#81c995] bg-[#e6f4ea] text-[#137333]' :
                selected === i ? 'border-[#f28b82] bg-[#fce8e6] text-[#c5221f]' :
                'border-[#f0f4f9] text-[#80868b]'
              }`}>
              {String.fromCharCode(65 + i)}. {opt}
            </button>
          ))}
        </div>
      )}

      {question.type === 'true_false' && (
        <div className="flex gap-2.5">
          {(['True', 'False'] as const).map(opt => {
            const val = opt === 'True'
            const isCorrect = question.correct === val
            const isSelected = selected === val
            return (
              <button
                key={opt}
                disabled={showResult}
                onClick={() => { setSelected(val); setShowResult(true); if (val === question.correct) setScore(s => s + 1) }}
                className={`flex-1 rounded-xl border py-2.5 text-xs font-medium transition-colors ${
                  !showResult ? 'border-[#e1e5ea] hover:border-[#1a73e8] hover:bg-[#e8f0fe]/40 text-[#1f1f1f]' :
                  isCorrect ? 'border-[#81c995] bg-[#e6f4ea] text-[#137333]' :
                  isSelected ? 'border-[#f28b82] bg-[#fce8e6] text-[#c5221f]' :
                  'border-[#f0f4f9] text-[#80868b]'
                }`}>
                {opt}
              </button>
            )
          })}
        </div>
      )}

      {showResult && (
        <div className={`rounded-xl p-3.5 text-xs ${selected === question.correct ? 'bg-[#e6f4ea] text-[#137333]' : 'bg-[#fce8e6] text-[#c5221f]'}`}>
          <p className="font-semibold mb-1">{selected === question.correct ? 'Correct' : 'Not quite'}</p>
          <p>{question.explanation}</p>
        </div>
      )}

      {showResult && (
        <button
          onClick={() => { setCurrent(c => c + 1); setSelected(null); setShowResult(false) }}
          className="w-full rounded-full bg-[#1a73e8] py-2.5 text-xs font-medium text-white hover:bg-[#1557b0]">
          {current < quiz.questions.length - 1 ? 'Next question' : 'Finish quiz'}
        </button>
      )}
    </div>
  )
}

function FlashcardsTab({ flashcards }: { flashcards: Flashcard[] }) {
  const [current, setCurrent] = useState(0)
  const [flipped, setFlipped] = useState(false)

  if (!flashcards.length) {
    return <div className="py-10 text-center text-xs text-[#5f6368]">No flashcards for this lesson yet.</div>
  }

  const card = flashcards[current]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-[#5f6368]">
        <span>{current + 1} / {flashcards.length}</span>
        <span className="rounded-full bg-[#f0f4f9] px-2.5 py-0.5 capitalize">{card.card_type}</span>
      </div>

      <div
        className={`flashcard cursor-pointer ${flipped ? 'flipped' : ''}`}
        onClick={() => setFlipped(!flipped)}
        style={{ perspective: '1000px', height: '190px' }}>
        <div className="flashcard-inner relative h-full w-full">
          <div className="flashcard-front absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-[#e1e5ea] bg-[#f8fafd] p-5 text-center">
            <p className="text-[11px] text-[#80868b] mb-2 uppercase tracking-wide">Tap to reveal</p>
            <p className="text-sm font-medium text-[#1f1f1f]">{card.front}</p>
          </div>
          <div className="flashcard-back absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-[#d2e3fc] bg-[#e8f0fe]/60 p-5 text-center">
            <p className="text-[11px] text-[#1a73e8] mb-2 uppercase tracking-wide">Answer</p>
            <p className="text-xs text-[#1f1f1f] leading-relaxed">{card.back}</p>
          </div>
        </div>
      </div>

      {flipped && (
        <div className="flex gap-2.5">
          <button
            onClick={() => { setFlipped(false); setCurrent(c => (c + 1) % flashcards.length) }}
            className="flex-1 rounded-full border border-[#f5c2c7] bg-[#fce8e6] py-2 text-xs font-medium text-[#c5221f]">
            Need revision
          </button>
          <button
            onClick={() => { setFlipped(false); setCurrent(c => (c + 1) % flashcards.length) }}
            className="flex-1 rounded-full border border-[#a8dab5] bg-[#e6f4ea] py-2 text-xs font-medium text-[#137333]">
            Know it
          </button>
        </div>
      )}
    </div>
  )
}

function AITab({ question, answer, loading, onQuestionChange, onAsk }: {
  question: string
  answer: string
  loading: boolean
  onQuestionChange: (q: string) => void
  onAsk: () => void
}) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-[#5f6368]">Ask anything about this lesson — grounded in your uploaded sources.</p>
      <div className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={e => onQuestionChange(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && onAsk()}
          placeholder="Ask a question…"
          className="flex-1 rounded-full border border-[#e1e5ea] bg-[#f8fafd] px-4 py-2 text-xs outline-none focus:border-[#1a73e8] focus:bg-white"
        />
        <button
          onClick={onAsk}
          disabled={loading || !question.trim()}
          className="rounded-full bg-[#1a73e8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1557b0] disabled:opacity-50">
          {loading ? '…' : 'Ask'}
        </button>
      </div>
      {answer && (
        <div className="rounded-2xl border border-[#e1e5ea] bg-[#f8fafd] p-4 text-xs text-[#1f1f1f] leading-relaxed whitespace-pre-wrap">
          {answer}
        </div>
      )}
    </div>
  )
}
