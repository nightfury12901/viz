/**
 * Spaced Repetition Algorithm (SM-2 based)
 * Determines when to show flashcards based on user performance
 */

export interface ReviewResult {
  ease_factor: number
  interval_days: number
  next_review_at: Date
}

export type ReviewQuality = 'know_it' | 'needs_revision'

export function calculateNextReview(
  currentEaseFactor: number,
  currentInterval: number,
  reviewCount: number,
  quality: ReviewQuality
): ReviewResult {
  let newEaseFactor = currentEaseFactor
  let newInterval = currentInterval

  if (quality === 'know_it') {
    // Correct answer - increase interval
    if (reviewCount === 0) {
      newInterval = 1
    } else if (reviewCount === 1) {
      newInterval = 6
    } else {
      newInterval = Math.round(currentInterval * currentEaseFactor)
    }
    // Slight ease factor increase for consistent correct answers
    newEaseFactor = Math.min(2.5, currentEaseFactor + 0.1)
  } else {
    // Wrong answer - reset interval
    newInterval = 1
    newEaseFactor = Math.max(1.3, currentEaseFactor - 0.2)
  }

  const nextReviewAt = new Date()
  nextReviewAt.setDate(nextReviewAt.getDate() + newInterval)

  return {
    ease_factor: newEaseFactor,
    interval_days: newInterval,
    next_review_at: nextReviewAt
  }
}

export function getDueCards<T extends { next_review_at: string | Date }>(cards: T[]): T[] {
  const now = new Date()
  return cards.filter(card => new Date(card.next_review_at) <= now)
}
