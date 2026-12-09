'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { formatDuration } from '@/lib/utils'
import type { Lesson, Quiz, Flashcard } from '@/types'

export default function LessonPage({ params }: { params: { courseId: string; lessonId: string } }) {
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [activeTab, setActiveTab] = useState<'overview' | 'quiz' | 'flashcards' | 'ai'>('overview')
  const [aiQuestion, setAiQuestion] = useState('')
  const [aiAnswer, setAiAnswer] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [altExplanation, setAltExplanation] = useState('')
  const [altLoading, setAltLoading] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1)
  const [showSubtitles, setShowSubtitles] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const load = async () => {
      const [{ data: lessonData }, { data: quizData }, { data: flashcardData }] = await Promise.all([
        supabase.from('lessons').select('*').eq('id', params.lessonId).single(),
        supabase.from('quizzes').select('*').eq('lesson_id', params.lessonId).single(),
        supabase.from('flashcards').select('*').eq('lesson_id', params.lessonId)
      ])
      setLesson(lessonData)
      setQuiz(quizData)
      setFlashcards(flashcardData ?? [])
    }
    load()
  }, [params.lessonId, supabase])

  const handleAskAI = async () => {
    if (!aiQuestion.trim()) return
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: aiQuestion, courseId: params.courseId, lessonId: params.lessonId })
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
        body: JSON.stringify({ lessonId: params.lessonId })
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
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500">
        <button onClick={() => router.push(`/courses/${params.courseId}`)} className="hover:text-gray-900">
          Course
        </button>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{lesson.title}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Video Player - Left/Main */}
        <div className="lg:col-span-2 space-y-4">
          {/* Video */}
          <div className="relative overflow-hidden rounded-2xl bg-gray-900 shadow-lg aspect-video">
            {lesson.generation_status === 'completed' && lesson.video_url ? (
              <>
                <video
                  ref={videoRef}
                  src={lesson.video_url}
                  className="h-full w-full object-cover"
                  controls
                  onRateChange={e => setPlaybackSpeed((e.target as HTMLVideoElement).playbackRate)}
                />
                {/* Subtitles overlay would go here */}
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-white">
                {lesson.generation_status === 'rendering' ? (
                  <>
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-white" />
                    <div className="text-center">
                      <p className="font-medium">Rendering video…</p>
                      <p className="text-sm text-white/60 mt-1">This usually takes 2-3 minutes</p>
                    </div>
                  </>
                ) : lesson.generation_status === 'queued' || lesson.generation_status === 'processing' ? (
                  <>
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-white" />
                    <div className="text-center">
                      <p className="font-medium capitalize">{lesson.generation_status.replace('_', ' ')}…</p>
                      <p className="text-sm text-white/60 mt-1">This lesson will be ready soon</p>
                    </div>
                  </>
                ) : (
                  <div className="text-center">
                    <div className="text-5xl mb-3">🎬</div>
                    <p className="font-medium">Video not available</p>
                    <p className="text-sm text-white/60">{lesson.generation_status}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Video controls bar */}
          {lesson.generation_status === 'completed' && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1">
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map(speed => (
                  <button
                    key={speed}
                    onClick={() => { if (videoRef.current) videoRef.current.playbackRate = speed; setPlaybackSpeed(speed) }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      playbackSpeed === speed ? 'bg-violet-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                    }`}>
                    {speed}x
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowSubtitles(!showSubtitles)}
                className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                  showSubtitles ? 'border-violet-200 bg-violet-50 text-violet-700' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                }`}>
                CC
              </button>
            </div>
          )}

          {/* AI Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleAlternativeExplanation}
              disabled={altLoading}
              className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-60">
              {altLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-3 w-3 animate-spin rounded-full border border-gray-500 border-t-transparent" />
                  Thinking…
                </span>
              ) : '🔄 Explain Differently'}
            </button>
            <button
              onClick={() => setActiveTab('ai')}
              className="flex-1 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-medium text-violet-700 hover:bg-violet-100 transition-colors">
              💬 Ask AI About This
            </button>
          </div>

          {altExplanation && (
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-800">
                <span>🔄</span> Alternative Explanation
              </div>
              <p className="text-sm text-blue-700 leading-relaxed whitespace-pre-wrap">{altExplanation}</p>
            </div>
          )}

          {/* Tabs */}
          <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
            <div className="flex border-b border-gray-100">
              {(['overview', 'quiz', 'flashcards', 'ai'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-3 text-sm font-medium capitalize transition-colors ${
                    activeTab === tab
                      ? 'border-b-2 border-violet-500 text-violet-700 bg-violet-50/50'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}>
                  {tab === 'ai' ? 'Ask AI' : tab}
                </button>
              ))}
            </div>

            <div className="p-5">
              {activeTab === 'overview' && (
                <OverviewTab lesson={lesson} />
              )}
              {activeTab === 'quiz' && quiz && (
                <QuizTab quiz={quiz} />
              )}
              {activeTab === 'flashcards' && (
                <FlashcardsTab flashcards={flashcards} />
              )}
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

        {/* Sidebar - Lesson list */}
        <LessonSidebar courseId={params.courseId} currentLessonId={params.lessonId} />
      </div>
    </div>
  )
}

function OverviewTab({ lesson }: { lesson: Lesson }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="mb-1 text-lg font-semibold text-gray-900">{lesson.title}</h2>
        {lesson.description && <p className="text-sm text-gray-500">{lesson.description}</p>}
      </div>

      {lesson.learning_objectives?.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-700">Learning Objectives</h3>
          <ul className="space-y-1.5">
            {lesson.learning_objectives.map((obj, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                <svg className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {obj}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(lesson.lesson_script?.key_concepts?.length ?? 0) > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-700">Key Concepts</h3>
          <div className="flex flex-wrap gap-2">
            {(lesson.lesson_script?.key_concepts ?? []).map((concept, i) => (
              <span key={i} className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
                {concept}
              </span>
            ))}
          </div>
        </div>
      )}

      {(lesson.lesson_script?.definitions?.length ?? 0) > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-700">Definitions</h3>
          <div className="space-y-2">
            {(lesson.lesson_script?.definitions ?? []).map((def, i) => (
              <div key={i} className="rounded-xl bg-gray-50 p-3">
                <span className="text-sm font-medium text-gray-900">{def.term}:</span>{' '}
                <span className="text-sm text-gray-600">{def.definition}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {(lesson.lesson_script?.real_world_examples?.length ?? 0) > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-700">Real-World Examples</h3>
          <div className="space-y-2">
            {(lesson.lesson_script?.real_world_examples ?? []).map((ex, i) => (
              <div key={i} className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                <span>💡</span>
                <span>{ex}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {lesson.source_references?.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-700">Source References</h3>
          <div className="space-y-1">
            {lesson.source_references.map((ref, i) => (
              <p key={i} className="text-xs text-gray-500">
                📄 {ref.filename}{ref.page ? `, p.${ref.page}` : ''}{ref.slide ? `, slide ${ref.slide}` : ''}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function QuizTab({ quiz }: { quiz: Quiz }) {
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<number | boolean | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [score, setScore] = useState(0)
  const [skipped, setSkipped] = useState(false)

  if (skipped) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p className="text-4xl mb-3">⏭️</p>
        <p className="font-medium text-gray-700">Quiz skipped</p>
        <button onClick={() => setSkipped(false)} className="mt-3 text-sm text-violet-600 hover:text-violet-700">
          Take quiz anyway
        </button>
      </div>
    )
  }

  if (current >= quiz.questions.length) {
    return (
      <div className="text-center py-8">
        <div className="text-5xl mb-4">{score >= quiz.questions.length * 0.7 ? '🎉' : '📚'}</div>
        <h3 className="text-xl font-bold text-gray-900 mb-1">Quiz Complete!</h3>
        <p className="text-gray-600 mb-4">Score: {score}/{quiz.questions.length}</p>
        <div className="inline-block rounded-full px-4 py-2 text-sm font-medium bg-violet-100 text-violet-700">
          {Math.round((score / quiz.questions.length) * 100)}% correct
        </div>
        <button onClick={() => { setCurrent(0); setScore(0); setSelected(null); setShowResult(false) }}
          className="mt-4 block w-full rounded-xl border border-gray-200 py-2.5 text-sm text-gray-600 hover:bg-gray-50">
          Try Again
        </button>
      </div>
    )
  }

  const question = quiz.questions[current]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">Question {current + 1} of {quiz.questions.length}</span>
        <button onClick={() => setSkipped(true)} className="text-sm text-gray-400 hover:text-gray-600">
          Skip Quiz →
        </button>
      </div>

      <div className="h-1.5 w-full rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${(current / quiz.questions.length) * 100}%` }} />
      </div>

      <p className="text-base font-medium text-gray-900">{question.question}</p>

      {question.type === 'multiple_choice' && question.options && (
        <div className="space-y-2">
          {question.options.map((opt, i) => (
            <button
              key={i}
              disabled={showResult}
              onClick={() => { setSelected(i); setShowResult(true); if (i === question.correct) setScore(s => s + 1) }}
              className={`w-full rounded-xl border p-3 text-left text-sm font-medium transition-colors ${
                !showResult ? 'border-gray-200 hover:border-violet-300 hover:bg-violet-50 text-gray-700' :
                i === question.correct ? 'border-green-300 bg-green-50 text-green-800' :
                selected === i ? 'border-red-300 bg-red-50 text-red-800' :
                'border-gray-100 text-gray-400'
              }`}>
              <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-current text-xs">
                {String.fromCharCode(65 + i)}
              </span>
              {opt}
            </button>
          ))}
        </div>
      )}

      {question.type === 'true_false' && (
        <div className="flex gap-3">
          {(['True', 'False'] as const).map((opt, i) => {
            const isCorrect = question.correct === (opt === 'True')
            const isSelected = selected === (opt === 'True')
            return (
              <button
                key={opt}
                disabled={showResult}
                onClick={() => { const val = opt === 'True'; setSelected(val); setShowResult(true); if (val === question.correct) setScore(s => s + 1) }}
                className={`flex-1 rounded-xl border py-3 text-sm font-medium transition-colors ${
                  !showResult ? 'border-gray-200 hover:border-violet-300 hover:bg-violet-50 text-gray-700' :
                  isCorrect ? 'border-green-300 bg-green-50 text-green-800' :
                  isSelected ? 'border-red-300 bg-red-50 text-red-800' :
                  'border-gray-100 text-gray-400'
                }`}>
                {opt}
              </button>
            )
          })}
        </div>
      )}

      {showResult && (
        <div className={`rounded-xl p-4 text-sm ${selected === question.correct || (typeof question.correct === 'boolean' && selected === question.correct) ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          <p className="font-medium mb-1">{selected === question.correct ? '✅ Correct!' : '❌ Incorrect'}</p>
          <p>{question.explanation}</p>
        </div>
      )}

      {showResult && (
        <button
          onClick={() => { setCurrent(c => c + 1); setSelected(null); setShowResult(false) }}
          className="w-full rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white hover:bg-violet-700">
          {current < quiz.questions.length - 1 ? 'Next Question →' : 'See Results'}
        </button>
      )}
    </div>
  )
}

function FlashcardsTab({ flashcards }: { flashcards: Flashcard[] }) {
  const [current, setCurrent] = useState(0)
  const [flipped, setFlipped] = useState(false)

  if (!flashcards.length) {
    return <div className="text-center py-8 text-gray-400">No flashcards for this lesson yet</div>
  }

  const card = flashcards[current]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>{current + 1} / {flashcards.length}</span>
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs capitalize">{card.card_type}</span>
      </div>

      {/* Flashcard */}
      <div
        className={`flashcard cursor-pointer ${flipped ? 'flipped' : ''}`}
        onClick={() => setFlipped(!flipped)}
        style={{ perspective: '1000px', height: '200px' }}>
        <div className="flashcard-inner relative h-full w-full">
          <div className="flashcard-front absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm">
            <p className="text-xs text-gray-400 mb-3 uppercase tracking-wide">Front — tap to reveal</p>
            <p className="text-base font-medium text-gray-900">{card.front}</p>
          </div>
          <div className="flashcard-back absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-violet-100 bg-violet-50 p-6 text-center shadow-sm">
            <p className="text-xs text-violet-400 mb-3 uppercase tracking-wide">Answer</p>
            <p className="text-sm text-violet-900 leading-relaxed">{card.back}</p>
          </div>
        </div>
      </div>

      {flipped && (
        <div className="flex gap-3">
          <button
            onClick={() => { setFlipped(false); setCurrent(c => (c - 1 + flashcards.length) % flashcards.length) }}
            className="flex-1 rounded-xl border border-red-200 bg-red-50 py-3 text-sm font-medium text-red-700 hover:bg-red-100">
            😕 Need Revision
          </button>
          <button
            onClick={() => { setFlipped(false); setCurrent(c => (c + 1) % flashcards.length) }}
            className="flex-1 rounded-xl border border-green-200 bg-green-50 py-3 text-sm font-medium text-green-700 hover:bg-green-100">
            ✅ Know It!
          </button>
        </div>
      )}

      <div className="flex justify-center gap-1">
        {flashcards.map((_, i) => (
          <button
            key={i}
            onClick={() => { setCurrent(i); setFlipped(false) }}
            className={`h-1.5 rounded-full transition-all ${i === current ? 'w-6 bg-violet-500' : 'w-1.5 bg-gray-200'}`}
          />
        ))}
      </div>
    </div>
  )
}

function AITab({ question, answer, loading, onQuestionChange, onAsk }: {
  question: string; answer: string; loading: boolean
  onQuestionChange: (q: string) => void; onAsk: () => void
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">Ask anything about this lesson. I'll answer based on your course materials.</p>

      <div className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={e => onQuestionChange(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && onAsk()}
          placeholder="e.g. What is the difference between TCP and UDP?"
          className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
        />
        <button
          onClick={onAsk}
          disabled={loading || !question.trim()}
          className="rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-60">
          {loading ? '…' : '→'}
        </button>
      </div>

      {answer && (
        <div className="rounded-2xl bg-gray-50 p-4 text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
          {answer}
        </div>
      )}
    </div>
  )
}

function LessonSidebar({ courseId, currentLessonId }: { courseId: string; currentLessonId: string }) {
  const [chapters, setChapters] = useState<any[]>([])
  const supabase = createClient()

  useEffect(() => {
    supabase.from('chapters').select('*, lessons(*)').eq('course_id', courseId).order('position').then(({ data }) => {
      setChapters(data ?? [])
    })
  }, [courseId, supabase])

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden h-fit">
      <div className="border-b border-gray-100 p-4">
        <h3 className="font-semibold text-gray-900 text-sm">Course Content</h3>
      </div>
      <div className="max-h-[60vh] overflow-y-auto divide-y divide-gray-50">
        {chapters.map(ch => (
          <div key={ch.id}>
            <div className="bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              {ch.title}
            </div>
            {(ch.lessons ?? []).sort((a: any, b: any) => a.position - b.position).map((lesson: any) => (
              <a
                key={lesson.id}
                href={`/courses/${courseId}/lessons/${lesson.id}`}
                className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                  lesson.id === currentLessonId
                    ? 'bg-violet-50 text-violet-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}>
                <div className={`h-2 w-2 rounded-full shrink-0 ${
                  lesson.generation_status === 'completed' ? 'bg-green-400' :
                  lesson.generation_status === 'rendering' ? 'bg-orange-400' :
                  'bg-gray-300'
                }`} />
                <span className="truncate">{lesson.title}</span>
              </a>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
