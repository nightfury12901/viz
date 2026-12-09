'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { calculateNextReview, type ReviewQuality } from '@/lib/spaced-repetition'
import { Shuffle, RotateCcw, Loader2 } from 'lucide-react'
import type { Flashcard, FlashcardReview } from '@/types'

export default function FlashcardsPage() {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [reviewsMap, setReviewsMap] = useState<Record<string, FlashcardReview>>({})
  const [current, setCurrent] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [loading, setLoading] = useState(true)
  const [knowCount, setKnowCount] = useState(0)
  const [reviseCount, setReviseCount] = useState(0)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: courses } = await supabase.from('courses').select('id').eq('user_id', user.id)
      if (!courses?.length) { setLoading(false); return }

      const { data: chapters } = await supabase.from('chapters').select('id').in('course_id', courses.map(c => c.id))
      if (!chapters?.length) { setLoading(false); return }

      const { data: lessons } = await supabase.from('lessons').select('id').in('chapter_id', chapters.map(c => c.id))
      if (!lessons?.length) { setLoading(false); return }

      const [{ data: cards }, { data: reviews }] = await Promise.all([
        supabase.from('flashcards').select('*').in('lesson_id', lessons.map(l => l.id)),
        supabase.from('flashcard_reviews').select('*').eq('user_id', user.id),
      ])

      const reviewByCard: Record<string, FlashcardReview> = {}
      for (const r of reviews ?? []) {
        reviewByCard[r.flashcard_id] = r
      }
      setReviewsMap(reviewByCard)

      // Prioritize cards that need revision or are due for review first
      const sorted = [...(cards ?? [])].sort((a, b) => {
        const ra = reviewByCard[a.id]
        const rb = reviewByCard[b.id]
        if (ra?.review_status === 'needs_revision' && rb?.review_status !== 'needs_revision') return -1
        if (rb?.review_status === 'needs_revision' && ra?.review_status !== 'needs_revision') return 1
        return 0
      })

      setFlashcards(sorted)
      setLoading(false)
    }
    load()
  }, [supabase])

  const recordReview = async (card: Flashcard, quality: ReviewQuality) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const existing = reviewsMap[card.id]
    const next = calculateNextReview(
      existing?.ease_factor ?? 2.5,
      existing?.interval_days ?? 1,
      existing?.review_count ?? 0,
      quality
    )

    const { data: updated } = await supabase
      .from('flashcard_reviews')
      .upsert(
        {
          user_id: user.id,
          flashcard_id: card.id,
          review_status: quality,
          ease_factor: next.ease_factor,
          interval_days: next.interval_days,
          next_review_at: next.next_review_at.toISOString(),
          last_reviewed_at: new Date().toISOString(),
          review_count: (existing?.review_count ?? 0) + 1,
        },
        { onConflict: 'user_id,flashcard_id' }
      )
      .select()
      .single()

    if (updated) {
      setReviewsMap(prev => ({ ...prev, [card.id]: updated }))
    }
  }

  const handleKnow = () => {
    const card = flashcards[current]
    if (card) recordReview(card, 'know_it')
    setKnowCount(k => k + 1)
    setFlipped(false)
    setCurrent(c => c + 1)
  }

  const handleRevise = () => {
    const card = flashcards[current]
    if (card) recordReview(card, 'needs_revision')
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
        <Loader2 className="h-7 w-7 animate-spin text-[#1a73e8]" />
      </div>
    )
  }

  if (!flashcards.length) {
    return (
      <div className="mx-auto max-w-md py-20 text-center space-y-3">
        <div className="text-5xl">🧠</div>
        <h2 className="text-xl font-medium text-[#1f1f1f]">No flashcards yet</h2>
        <p className="text-sm text-[#5f6368]">Flashcards are generated automatically when you create a notebook.</p>
      </div>
    )
  }

  if (current >= flashcards.length) {
    return (
      <div className="mx-auto max-w-md py-16 text-center space-y-6 rounded-3xl border border-[#e1e5ea] bg-white p-8">
        <div className="text-5xl">🎉</div>
        <h2 className="text-2xl font-medium text-[#1f1f1f]">Review complete</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#e6f4ea] p-4">
            <p className="text-2xl font-semibold text-[#137333]">{knowCount}</p>
            <p className="text-xs text-[#137333]">Know it</p>
          </div>
          <div className="rounded-2xl bg-[#fce8e6] p-4">
            <p className="text-2xl font-semibold text-[#c5221f]">{reviseCount}</p>
            <p className="text-xs text-[#c5221f]">Need revision</p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => { setCurrent(0); setFlipped(false); setKnowCount(0); setReviseCount(0) }}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1a73e8] py-3 text-sm font-medium text-white hover:bg-[#1557b0]">
            <RotateCcw className="h-4 w-4" />
            Review again
          </button>
          <button
            onClick={handleShuffle}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#e1e5ea] py-3 text-sm font-medium text-[#444746] hover:bg-[#f0f4f9]">
            <Shuffle className="h-4 w-4" />
            Shuffle &amp; restart
          </button>
        </div>
      </div>
    )
  }

  const card = flashcards[current]

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-normal text-[#1f1f1f]">Flashcards</h1>
          <p className="text-sm text-[#5f6368]">Card {current + 1} of {flashcards.length}</p>
        </div>
        <button
          onClick={handleShuffle}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#e1e5ea] bg-white px-4 py-2 text-xs font-medium text-[#444746] hover:bg-[#f0f4f9]">
          <Shuffle className="h-3.5 w-3.5" />
          Shuffle
        </button>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[#f0f4f9]">
        <div className="h-full rounded-full bg-[#1a73e8] transition-all" style={{ width: `${(current / flashcards.length) * 100}%` }} />
      </div>

      <div
        className={`flashcard cursor-pointer ${flipped ? 'flipped' : ''}`}
        onClick={() => setFlipped(!flipped)}
        style={{ perspective: '1000px', height: '290px' }}>
        <div className="flashcard-inner relative h-full w-full">
          <div className="flashcard-front absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-[#e1e5ea] bg-white p-8 text-center">
            <span className="mb-4 rounded-full bg-[#e8f0fe] px-3 py-1 text-xs font-medium text-[#1a73e8] capitalize">
              {card.card_type}
            </span>
            <p className="text-lg font-medium text-[#1f1f1f]">{card.front}</p>
            <p className="mt-4 text-xs text-[#80868b]">Tap card to reveal answer</p>
          </div>
          <div className="flashcard-back absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-[#d2e3fc] bg-[#e8f0fe]/50 p-8 text-center">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[#1a73e8]">Answer</p>
            <p className="text-base text-[#1f1f1f] leading-relaxed">{card.back}</p>
          </div>
        </div>
      </div>

      {flipped && (
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleRevise}
            className="rounded-2xl border border-[#f5c2c7] bg-[#fce8e6] py-4 text-sm font-medium text-[#c5221f] hover:bg-[#fad2cf] transition-colors">
            Need revision
          </button>
          <button
            onClick={handleKnow}
            className="rounded-2xl border border-[#a8dab5] bg-[#e6f4ea] py-4 text-sm font-medium text-[#137333] hover:bg-[#ceead6] transition-colors">
            Know it
          </button>
        </div>
      )}
    </div>
  )
}
