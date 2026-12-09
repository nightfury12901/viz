'use client'

import { useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { formatBytes, getFileType, MAX_FILE_SIZE } from '@/lib/utils'
import { Upload, X, Check, Loader2, ArrowLeft, Sparkles } from 'lucide-react'
import type { UploadFile } from '@/types'

export default function NewCoursePage() {
  const [courseTitle, setCourseTitle] = useState('')
  const [courseDescription, setCourseDescription] = useState('')
  const [educationLevel, setEducationLevel] = useState('')
  const [files, setFiles] = useState<UploadFile[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const supabase = createClient()

  const addFiles = (newFiles: FileList | File[]) => {
    const toAdd: UploadFile[] = []
    Array.from(newFiles).forEach(file => {
      const type = getFileType(file.name)
      if (!type) {
        setError(`${file.name} is not a supported format (PDF, PPT, PPTX, DOCX, EPUB)`)
        return
      }
      if (file.size > MAX_FILE_SIZE) {
        setError(`${file.name} exceeds the 50MB size limit`)
        return
      }
      toAdd.push({
        id: `${Date.now()}-${Math.random()}`,
        file,
        name: file.name,
        size: file.size,
        type,
        status: 'pending',
        progress: 0,
      })
    })
    setFiles(prev => [...prev, ...toAdd])
    setError('')
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    addFiles(e.dataTransfer.files)
  }, [])

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  const handleCreate = async () => {
    if (!courseTitle.trim()) { setError('Please enter a notebook name'); return }
    if (!files.length) { setError('Please add at least one source file'); return }

    setCreating(true)
    setError('')

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { data: course, error: courseErr } = await supabase.from('courses').insert({
        user_id: user.id,
        title: courseTitle.trim(),
        description: courseDescription.trim() || null,
        education_level: educationLevel || null,
        status: 'created',
      }).select().single()

      if (courseErr) throw courseErr

      setFiles(prev => prev.map(f => ({ ...f, status: 'uploading' })))

      for (const uploadFile of files) {
        const path = `${user.id}/${course.id}/${uploadFile.name}`

        const { error: uploadErr } = await supabase.storage
          .from('documents')
          .upload(path, uploadFile.file, { upsert: true })

        if (uploadErr) {
          setFiles(prev => prev.map(f =>
            f.id === uploadFile.id ? { ...f, status: 'error', error: uploadErr.message } : f
          ))
          continue
        }

        await supabase.from('documents').insert({
          course_id: course.id,
          filename: uploadFile.name,
          file_type: uploadFile.type,
          storage_path: path,
          file_size: uploadFile.size,
          processing_status: 'pending',
        })

        setFiles(prev => prev.map(f =>
          f.id === uploadFile.id ? { ...f, status: 'completed', progress: 100 } : f
        ))
      }

      const processRes = await fetch('/api/courses/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: course.id }),
      })

      if (!processRes.ok) {
        const errBody = await processRes.json().catch(() => ({}))
        throw new Error(errBody.error || 'Document processing failed. Please try again.')
      }

      router.push(`/courses/${course.id}/processing`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create notebook')
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e1e5ea] bg-white text-[#444746] hover:bg-[#f0f4f9]">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-normal text-[#1f1f1f]">Create a new notebook</h1>
          <p className="text-sm text-[#5f6368]">Add your study sources to generate visual lessons, quizzes, and flashcards.</p>
        </div>
      </div>

      {/* Notebook details */}
      <div className="rounded-2xl border border-[#e1e5ea] bg-white p-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#444746]">Notebook title *</label>
          <input
            type="text"
            value={courseTitle}
            onChange={e => setCourseTitle(e.target.value)}
            placeholder="e.g. Computer Networks, Organic Chemistry"
            className="w-full rounded-xl border border-[#e1e5ea] bg-[#f8fafd] px-4 py-3 text-sm text-[#1f1f1f] outline-none focus:border-[#1a73e8] focus:bg-white transition-all"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#444746]">Description <span className="text-[#80868b]">(optional)</span></label>
          <textarea
            value={courseDescription}
            onChange={e => setCourseDescription(e.target.value)}
            placeholder="What syllabus or chapters does this cover?"
            rows={2}
            className="w-full rounded-xl border border-[#e1e5ea] bg-[#f8fafd] px-4 py-3 text-sm text-[#1f1f1f] outline-none focus:border-[#1a73e8] focus:bg-white transition-all resize-none"
          />
        </div>
        <div>
          <label htmlFor="education-level" className="mb-1.5 block text-xs font-medium text-[#444746]">Learner level <span className="text-[#80868b]">(optional; inferred from sources when blank)</span></label>
          <select id="education-level" value={educationLevel} onChange={e => setEducationLevel(e.target.value)} className="w-full rounded-xl border border-[#e1e5ea] bg-[#f8fafd] px-4 py-3 text-sm text-[#1f1f1f] outline-none focus:border-[#1a73e8] focus:bg-white">
            <option value="">Infer from uploaded material</option>
            <option>Primary school</option>
            <option>Middle school</option>
            <option>Secondary or higher secondary</option>
            <option>Undergraduate</option>
            <option>Postgraduate or professional</option>
            <option>Professional or vocational</option>
            <option>Independent lifelong learning</option>
          </select>
        </div>
      </div>

      {/* Add sources dropzone (NotebookLM modal style) */}
      <div className="rounded-2xl border border-[#e1e5ea] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[#1f1f1f]">Add sources</h2>
          <span className="text-xs text-[#5f6368]">PDF, PPT, PPTX, DOCX, EPUB · max 50MB</span>
        </div>

        <div
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center transition-all ${
            isDragging ? 'border-[#1a73e8] bg-[#e8f0fe]/60' : 'border-[#c7d0db] bg-[#f8fafd] hover:border-[#1a73e8] hover:bg-[#e8f0fe]/30'
          }`}>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.ppt,.pptx,.docx,.epub"
            className="hidden"
            onChange={e => e.target.files && addFiles(e.target.files)}
          />
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
            <Upload className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-[#1f1f1f]">Upload sources</p>
          <p className="mt-1 text-xs text-[#5f6368]">Drag &amp; drop or choose files from your computer</p>
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            {files.map(f => (
              <div key={f.id} className="flex items-center gap-3 rounded-xl border border-[#e1e5ea] bg-[#f8fafd] px-3.5 py-2.5">
                <span className="rounded-lg bg-white border border-[#e1e5ea] px-2 py-1 text-[11px] font-semibold text-[#444746] uppercase">
                  {f.type}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm text-[#1f1f1f]">{f.name}</p>
                  <p className="text-[11px] text-[#5f6368]">{formatBytes(f.size)}</p>
                </div>
                {f.status === 'uploading' && <Loader2 className="h-4 w-4 animate-spin text-[#1a73e8]" />}
                {f.status === 'completed' && <Check className="h-4 w-4 text-[#1e8e3e]" />}
                {f.status === 'error' && <span className="text-xs text-[#d93025]">{f.error || 'Error'}</span>}
                {f.status === 'pending' && (
                  <button onClick={() => removeFile(f.id)} className="text-[#80868b] hover:text-[#1f1f1f]">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-[#f5c2c7] bg-[#fce8e6] px-4 py-3 text-sm text-[#c5221f]">{error}</div>
      )}

      <button
        onClick={handleCreate}
        disabled={creating || !courseTitle.trim() || !files.length}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1a73e8] py-3.5 text-sm font-medium text-white hover:bg-[#1557b0] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
        {creating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Uploading &amp; analyzing sources…
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Create notebook &amp; analyze sources
          </>
        )}
      </button>
    </div>
  )
}
