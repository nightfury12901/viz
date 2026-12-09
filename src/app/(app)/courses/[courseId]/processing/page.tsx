'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Sparkles, Loader2, AlertCircle, RotateCcw } from 'lucide-react'

export default function ProcessingPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const [message, setMessage] = useState('Reading your sources…')
  const [progress, setProgress] = useState(20)
  const [failed, setFailed] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [docInfo, setDocInfo] = useState<{ total: number; done: number }>({ total: 0, done: 0 })
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const checkStatus = async () => {
      const [{ data: course }, { data: docs }] = await Promise.all([
        supabase.from('courses').select('status').eq('id', courseId).single(),
        supabase.from('documents').select('processing_status').eq('course_id', courseId),
      ])

      const total = docs?.length ?? 0
      const done = docs?.filter(d => d.processing_status === 'completed').length ?? 0
      setDocInfo({ total, done })

      if (total > 0 && done < total) {
        setMessage(`Extracting text & running OCR on ${total} source${total > 1 ? 's' : ''} (${done}/${total} done)…`)
        setProgress(Math.max(20, Math.round((done / total) * 70) + 15))
      } else if (total > 0 && done === total) {
        setMessage('Designing your structured syllabus outline with AI…')
        setProgress(88)
      }

      if (course?.status === 'outline_ready') {
        setProgress(100)
        router.push(`/courses/${courseId}/outline`)
        return true
      }
      if (course?.status === 'ready' || course?.status === 'generating') {
        router.push(`/courses/${courseId}`)
        return true
      }
      if (course?.status === 'failed') {
        setFailed(true)
        return true
      }
      return false
    }

    checkStatus()
    const interval = setInterval(async () => {
      const done = await checkStatus()
      if (done) clearInterval(interval)
    }, 2500)

    return () => {
      clearInterval(interval)
    }
  }, [courseId, router, supabase])

  const handleRetry = async () => {
    setRetrying(true)
    setFailed(false)
    setProgress(20)
    setMessage('Restarting document processing…')
    await fetch('/api/courses/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseId }),
    })
    setRetrying(false)
  }

  if (failed) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-[#f5c2c7] bg-white p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#fce8e6] text-[#c5221f]">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-medium text-[#1f1f1f]">Processing failed</h2>
          <p className="text-sm text-[#5f6368]">
            We couldn&apos;t finish reading one or more uploaded files. You can retry processing or upload different files.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              onClick={handleRetry}
              disabled={retrying}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-5 py-2 text-xs font-medium text-white hover:bg-[#1557b0]">
              <RotateCcw className="h-3.5 w-3.5" />
              Retry processing
            </button>
            <Link
              href={`/courses/${courseId}`}
              className="rounded-full border border-[#e1e5ea] px-5 py-2 text-xs font-medium text-[#444746] hover:bg-[#f0f4f9]">
              Open notebook
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-[65vh] items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-[#e1e5ea] bg-white p-8 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <div>
          <h2 className="text-xl font-medium text-[#1f1f1f]">Preparing your notebook</h2>
          <p className="mt-1.5 text-sm text-[#5f6368]">{message}</p>
          {docInfo.total > 0 && (
            <p className="mt-1 text-xs text-[#80868b]">
              Large or image-based PDFs (100+ pages) can take 1–3 minutes for OCR.
            </p>
          )}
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
