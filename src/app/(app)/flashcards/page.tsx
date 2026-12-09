'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Flashcard } from '@/types'

export default function FlashcardsPage() {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [current, setCurrent] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [mode, setMode] = useState<'all' | 'review'>('all')
  const [loading, setLoading] = useState(true)
  const [knowCount, setKnowCount] = useState(0)
  const [reviseCount, setReviseCount] = useState(0)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Get all flashcards for the user's courses
      const { data: courses } = await supabase.from('courses').select('id').eq('user_id', user.id)
      if (!courses?.length) { setLoading(false); return }

      const { data: chapters } = await supabase.from('chapters').select('id').in('course_id', courses.map(c => c.id))
      if (!chapters?.length) { setLoading(false); return }

      const { data: lessons } = await supabase.from('lessons').select('id').in('chapter_id', chapters.map(c => c.id))
      if (!lessons?.length) { setLoading(false); return }

      const { data: cards } = await supabase.from('flashcards').select('*').in('lesson_id', lessons.map(l => l.id))
      setFlashcards(cards ?? [])
      setLoading(false)
    }
    load()
  }, [supabase])

  const handleKnow = () => {
    setKnowCount(k => k + 1)
    setFlipped(false)
    setCurrent(c => c + 1)
  }

  const handleRevise = () => {
    setReviseCount(r => r + 1)
    setFlipped(false)
    setCurrent(c => c + 1)
  }

  const handleShuffle = () => {
    setFlashcards(prev => [...prev].sort(() => Math.random() - 0.5))
    setCurrent(0)
    setFlipped(false)
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
      </div>
    )
  }

  if (!flashcards.length) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="text-6xl">🧠</div>
        <h2 className="text-xl font-semibold text-gray-900">No flashcards yet</h2>
        <p className="text-gray-500">Flashcards are automatically generated when your lessons are ready.</p>
      </div>
    )
  }

  if (current >= flashcards.length) {
    return (
      <div className="mx-auto max-w-md py-16 text-center space-y-6">
        <div className="text-6xl">🎉</div>
        <h2 className="text-2xl font-bold text-gray-900">Review Complete!</h2>
        <div className="flex gap-4 justify-center">
          <div className="rounded-2xl border border-green-100 bg-green-50 p-5 text-center">
            <p className="text-3xl font-bold text-green-700">{knowCount}</p>
            <p className="text-sm text-green-600">Know it ✅</p>
          </div>
          <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-center">
            <p className="text-3xl font-bold text-red-700">{reviseCount}</p>
            <p className="text-sm text-red-600">Need revision 📝</p>
          </div>
        </div>
        <button
          onClick={() => { setCurrent(0); setFlipped(false); setKnowCount(0); setReviseCount(0) }}
          className="rounded-xl bg-violet-600 px-8 py-3 text-sm font-semibold text-white hover:bg-violet-700">
          Review Again
        </button>
        <button
          onClick={handleShuffle}
          className="block w-full rounded-xl border border-gray-200 py-3 text-sm text-gray-600 hover:bg-gray-50">
          Shuffle & Restart
        </button>
      </div>
    )
  }

  const card = flashcards[current]

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Flashcards</h1>
        <p className="mt-1 text-gray-500">{flashcards.length} cards across all courses</p>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">Card {current + 1} of {flashcards.length}</span>
        <button onClick={handleShuffle} className="text-sm text-violet-600 hover:text-violet-700 font-medium">
          🔀 Shuffle
        </button>
      </div>

      {/* Progress */}
      <div className="h-2 w-full rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-violet-500 transition-all" style={{ width: `${(current / flashcards.length) * 100}%` }} />
      </div>

      {/* Stats */}
      <div className="flex gap-3">
        <div className="flex-1 rounded-xl border border-green-100 bg-green-50 py-2 text-center">
          <span className="text-sm font-medium text-green-700">✅ {knowCount} know it</span>
        </div>
        <div className="flex-1 rounded-xl border border-red-100 bg-red-50 py-2 text-center">
          <span className="text-sm font-medium text-red-700">📝 {reviseCount} to revise</span>
        </div>
      </div>

      {/* Flashcard */}
      <div
        className={`flashcard cursor-pointer ${flipped ? 'flipped' : ''}`}
        onClick={() => setFlipped(!flipped)}
        style={{ perspective: '1000px', height: '280px' }}>
        <div className="flashcard-inner relative h-full w-full">
          <div className="flashcard-front absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
            <div className="mb-3 inline-block rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700 capitalize">
              {card.card_type}
            </div>
            <p className="text-lg font-medium text-gray-900">{card.front}</p>
            <p className="mt-4 text-sm text-gray-400">Tap to reveal answer</p>
          </div>
          <div className="flashcard-back absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-indigo-50 p-8 text-center shadow-sm">
            <p className="text-xs font-medium text-violet-400 mb-3 uppercase tracking-wide">Answer</p>
            <p className="text-base text-gray-800 leading-relaxed">{card.back}</p>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      {flipped && (
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={handleRevise}
            className="rounded-2xl border-2 border-red-200 bg-red-50 py-5 text-center hover:bg-red-100 transition-colors">
            <span className="text-2xl block mb-1">😕</span>
            <span className="text-sm font-semibold text-red-700">Need Revision</span>
          </button>
          <button
            onClick={handleKnow}
            className="rounded-2xl border-2 border-green-200 bg-green-50 py-5 text-center hover:bg-green-100 transition-colors">
            <span className="text-2xl block mb-1">✅</span>
            <span className="text-sm font-semibold text-green-700">Know It!</span>
          </button>
        </div>
      )}
    </div>
  )
}
