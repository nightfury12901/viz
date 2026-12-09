'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function ProcessingPage({ params }: { params: { courseId: string } }) {
  const [status, setStatus] = useState('processing')
  const [message, setMessage] = useState('Analyzing your documents…')
  const [progress, setProgress] = useState(10)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const steps = [
      { delay: 1000, status: 'processing', message: 'Extracting text and structure…', progress: 25 },
      { delay: 3000, status: 'processing', message: 'Identifying chapters and concepts…', progress: 50 },
      { delay: 5000, status: 'processing', message: 'Building learning sequence…', progress: 75 },
      { delay: 7000, status: 'outline_ready', message: 'Course outline ready!', progress: 100 },
    ]

    const timers = steps.map(step =>
      setTimeout(() => {
        setStatus(step.status)
        setMessage(step.message)
        setProgress(step.progress)
        if (step.status === 'outline_ready') {
          setTimeout(() => router.push(`/courses/${params.courseId}/outline`), 1000)
        }
      }, step.delay)
    )

    // Also poll the actual DB
    const interval = setInterval(async () => {
      const { data } = await supabase.from('courses').select('status').eq('id', params.courseId).single()
      if (data?.status === 'outline_ready') {
        clearInterval(interval)
        router.push(`/courses/${params.courseId}/outline`)
      }
    }, 3000)

    return () => { timers.forEach(clearTimeout); clearInterval(interval) }
  }, [params.courseId, router, supabase])

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md text-center space-y-6">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-violet-100">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
        </div>
        <div>
          <h2 className="mb-2 text-xl font-bold text-gray-900">Processing Your Documents</h2>
          <p className="text-gray-500">{message}</p>
        </div>
        <div className="rounded-full bg-gray-100 p-1">
          <div
            className="h-2 rounded-full bg-violet-500 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="rounded-xl bg-violet-50 border border-violet-100 p-4 text-sm text-violet-700">
          <p>✨ AI is reading your materials and building a personalized learning outline just for you.</p>
        </div>
      </div>
    </div>
  )
}
