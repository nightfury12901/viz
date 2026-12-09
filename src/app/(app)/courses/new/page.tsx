'use client'

import { useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatBytes, getFileType, MAX_FILE_SIZE } from '@/lib/utils'
import type { UploadFile } from '@/types'

export default function NewCoursePage() {
  const [courseTitle, setCourseTitle] = useState('')
  const [courseDescription, setCourseDescription] = useState('')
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
    if (!courseTitle.trim()) { setError('Please enter a course title'); return }
    if (!files.length) { setError('Please add at least one file'); return }

    setCreating(true)
    setError('')

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Create course record
      const { data: course, error: courseErr } = await supabase.from('courses').insert({
        user_id: user.id,
        title: courseTitle.trim(),
        description: courseDescription.trim() || null,
        status: 'created',
      }).select().single()

      if (courseErr) throw courseErr

      // Upload files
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

        // Create document record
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

      // Trigger document processing via API
      await fetch('/api/courses/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: course.id }),
      })

      router.push(`/courses/${course.id}/processing`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create course')
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Create New Course</h1>
        <p className="mt-1 text-gray-500">Upload your study materials and AI will build a visual learning course</p>
      </div>

      {/* Course details */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm space-y-5">
        <h2 className="font-semibold text-gray-900">Course Details</h2>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Course Name *</label>
          <input
            type="text"
            value={courseTitle}
            onChange={e => setCourseTitle(e.target.value)}
            placeholder="e.g. Computer Networks, Organic Chemistry"
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 transition-all"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">Description <span className="text-gray-400">(optional)</span></label>
          <textarea
            value={courseDescription}
            onChange={e => setCourseDescription(e.target.value)}
            placeholder="Brief description of what this course covers"
            rows={2}
            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 transition-all resize-none"
          />
        </div>
      </div>

      {/* File upload */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-gray-900">Upload Study Materials</h2>

        <div
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
            isDragging ? 'border-violet-500 bg-violet-50' : 'border-gray-200 hover:border-violet-300 hover:bg-gray-50'
          }`}>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.ppt,.pptx,.docx,.epub"
            className="hidden"
            onChange={e => e.target.files && addFiles(e.target.files)}
          />
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100">
            <svg className="h-7 w-7 text-violet-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <p className="text-base font-medium text-gray-900">Drop files here or click to browse</p>
          <p className="mt-1 text-sm text-gray-500">PDF, PPT, PPTX, DOCX, EPUB — up to 50MB each</p>
        </div>

        {/* File list */}
        {files.length > 0 && (
          <div className="space-y-2">
            {files.map(f => (
              <div key={f.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-sm font-medium text-gray-600 uppercase">
                  {f.type}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">{f.name}</p>
                  <p className="text-xs text-gray-500">{formatBytes(f.size)}</p>
                </div>
                {f.status === 'uploading' && (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-violet-600 border-t-transparent" />
                )}
                {f.status === 'completed' && (
                  <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {f.status === 'error' && (
                  <span className="text-xs text-red-500">Error</span>
                )}
                {f.status === 'pending' && (
                  <button onClick={() => removeFile(f.id)} className="text-gray-400 hover:text-gray-600">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</div>
      )}

      <button
        onClick={handleCreate}
        disabled={creating || !courseTitle.trim() || !files.length}
        className="w-full rounded-xl bg-violet-600 py-4 text-sm font-semibold text-white hover:bg-violet-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed">
        {creating ? (
          <span className="flex items-center justify-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Creating Course…
          </span>
        ) : (
          '✨ Create Course & Process Documents'
        )}
      </button>

      <p className="text-center text-xs text-gray-400">
        AI will analyze your documents and create a structured course outline for your review.
      </p>
    </div>
  )
}
