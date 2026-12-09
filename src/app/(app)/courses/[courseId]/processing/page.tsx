'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Sparkles, Loader2 } from 'lucide-react'

export default function ProcessingPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const [message, setMessage] = useState('Reading your sources…')
  const [progress, setProgress] = useState(15)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const steps = [
      { delay: 1000, message: 'Extracting text, slides, and headings…', progress: 35 },
      { delay: 2800, message: 'Identifying key concepts and chapters…', progress: 65 },
      { delay: 4800, message: 'Building your notebook outline…', progress: 90 },
    ]

    const timers = steps.map(step =>
      setTimeout(() => {
        setMessage(step.message)
        setProgress(step.progress)
      }, step.delay)
    )

    const interval = setInterval(async () => {
      const { data } = await supabase.from('courses').select('status').eq('id', courseId).single()
      if (data?.status === 'outline_ready') {
        clearInterval(interval)
        setProgress(100)
        router.push(`/courses/${courseId}/outline`)
      } else if (data?.status === 'ready' || data?.status === 'generating') {
        clearInterval(interval)
        router.push(`/courses/${courseId}`)
      }
    }, 2000)

    return () => {
      timers.forEach(clearTimeout)
      clearInterval(interval)
    }
  }, [courseId, router, supabase])

  return (
    <div className="flex min-h-[65vh] items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-[#e1e5ea] bg-white p-8 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <div>
          <h2 className="text-xl font-medium text-[#1f1f1f]">Preparing your notebook</h2>
          <p className="mt-1.5 text-sm text-[#5f6368]">{message}</p>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f0f4f9]">
          <div
            className="h-full rounded-full bg-[#1a73e8] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#f0f4f9] px-4 py-2 text-xs text-[#444746]">
          <Sparkles className="h-3.5 w-3.5 text-[#1a73e8]" />
          Structuring concepts into visual lessons
        </div>
      </div>
    </div>
  )
}
