'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  FileText, Plus, Send, Sparkles, Play, Brain, HelpCircle, BookOpen,
  CheckCircle2, Loader2, Clock, AlertCircle, ChevronRight, Layers, ArrowLeft, Mic, Square, RotateCcw, Share2, Settings
} from 'lucide-react'
import type { Course, Document, Chapter, Lesson } from '@/types'

interface NotebookWorkspaceProps {
  course: Course
  documents: Document[]
  chapters: (Chapter & { lessons: Lesson[] })[]
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  sources?: { filename: string; page?: number }[]
}

export function NotebookWorkspace({ course: initialCourse, documents, chapters: initialChapters }: NotebookWorkspaceProps) {
  const supabase = createClient()
  const [course, setCourse] = useState(initialCourse)
  const [chapters, setChapters] = useState(initialChapters)
  const [mobilePanel, setMobilePanel] = useState<'sources' | 'chat' | 'studio'>('chat')
  const [selectedDocs, setSelectedDocs] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(documents.map(d => [d.id, true]))
  )
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [asking, setAsking] = useState(false)
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [shareLabel, setShareLabel] = useState('Share')
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Live poll while course or any lesson is actively processing/generating
  useEffect(() => {
    const hasActive =
      course.status === 'processing' ||
      course.status === 'generating' ||
      course.status === 'created' ||
      chapters.some(ch =>
        (ch.lessons ?? []).some(l => !['completed', 'failed'].includes(l.generation_status))
      )

    if (!hasActive) return

    const timer = setInterval(async () => {
      const [{ data: freshCourse }, { data: freshChapters }] = await Promise.all([
        supabase.from('courses').select('*').eq('id', course.id).single(),
        supabase.from('chapters').select('*, lessons(*)').eq('course_id', course.id).order('position'),
      ])
      if (freshCourse) setCourse(freshCourse)
      if (freshChapters) setChapters(freshChapters as (Chapter & { lessons: Lesson[] })[])
    }, 4000)

    return () => clearInterval(timer)
  }, [course.id, course.status, chapters, supabase])

  const allLessons = chapters.flatMap(ch =>
    [...(ch.lessons ?? [])].sort((a, b) => a.position - b.position)
  )
  const completedLessons = allLessons.filter(l => l.generation_status === 'completed')
  const firstWatchable = completedLessons[0]
  const activeSourceCount = Object.values(selectedDocs).filter(Boolean).length

  const toggleDoc = (id: string) => {
    setSelectedDocs(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const handleRetryLesson = async (lessonId: string) => {
    setRetryingId(lessonId)
    try {
      await fetch(`/api/lessons/${lessonId}/retry`, { method: 'POST' })
      setChapters(prev =>
        prev.map(ch => ({
          ...ch,
          lessons: (ch.lessons ?? []).map(l =>
            l.id === lessonId ? { ...l, generation_status: 'processing' } : l
          ),
        }))
      )
    } finally {
      setRetryingId(null)
    }
  }

  const toggleVoiceRecording = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop()
      setRecording(false)
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []

      recorder.ondataavailable = e => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop())
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        setTranscribing(true)
        try {
          const fd = new FormData()
          fd.append('audio', blob, 'question.webm')
          const res = await fetch('/api/ai/transcribe', { method: 'POST', body: fd })
          const data = await res.json()
          if (data.text) {
            setInput(prev => (prev ? `${prev} ${data.text}` : data.text))
          }
        } finally {
          setTranscribing(false)
        }
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setRecording(true)
    } catch {
      // Microphone permission denied or unavailable
    }
  }

  const handleAsk = async (promptText?: string) => {
    const query = (promptText ?? input).trim()
    if (!query || asking) return

    setMessages(prev => [...prev, { role: 'user', content: query }])
    if (!promptText) setInput('')
    setAsking(true)

    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: query, courseId: course.id }),
      })
      const data = await res.json()
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer ?? 'Sorry, I could not generate an answer right now.',
          sources: data.sources,
        },
      ])
    } catch {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: 'Something went wrong while querying your sources. Please try again.' },
      ])
    } finally {
      setAsking(false)
    }
  }

  const starterPrompts = [
    'Summarize the key concepts in this notebook',
    'Explain the hardest topic with a simple analogy',
    'What are the most important terms to remember?',
  ]

  return (
    <div className="notebook-workspace" data-notebook-theme="dark">
      {/* Notebook toolbar */}
      <div className="flex h-14 items-center justify-between gap-3 border-b border-[#303134] px-5 lg:px-7">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#202124] text-[#8ab4f8] hover:bg-[#303134] transition-colors"
            title="Back to notebooks">
            <BookOpen className="h-4.5 w-4.5" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="truncate text-lg font-medium text-[#e8eaed]">{course.title}</h1>
              <CourseStatusPill status={course.status} />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {course.status === 'outline_ready' && <Link href={`/courses/${course.id}/outline`} className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#8ab4f8] px-4 py-2 text-sm font-medium text-[#101114] hover:bg-[#aecbfa] transition-colors"><Sparkles className="h-4 w-4" />Review outline</Link>}
          <Link href="/courses/new" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-[#e8eaed] hover:bg-[#202124]"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Create notebook</span></Link>
          <button onClick={async () => { try { if (navigator.share) await navigator.share({ title: course.title, url: window.location.href }); else { await navigator.clipboard.writeText(window.location.href); setShareLabel('Copied'); setTimeout(() => setShareLabel('Share'), 1800) } } catch { /* Share sheet dismissed */ } }} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-[#e8eaed] hover:bg-[#202124]" aria-label="Share notebook"><Share2 className="h-4 w-4" /><span className="hidden sm:inline">{shareLabel}</span></button>
          <Link href="/settings" aria-label="Settings" className="flex h-9 w-9 items-center justify-center rounded-full text-[#bdc1c6] hover:bg-[#202124]"><Settings className="h-4 w-4" /></Link>
        </div>
      </div>

      {/* Mobile Panel Switcher */}
      <div className="mx-3 mt-3 flex rounded-full border border-[#3c4043] bg-[#202124] p-1 lg:hidden">
        {(['sources', 'chat', 'studio'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setMobilePanel(tab)}
            className={`flex-1 rounded-full py-2 text-xs font-medium capitalize transition-colors ${
              mobilePanel === tab ? 'bg-[#e8f0fe] text-[#1a73e8]' : 'text-[#5f6368]'
            }`}>
            {tab === 'sources' ? `Sources (${documents.length})` : tab === 'chat' ? 'Chat' : `Studio (${allLessons.length})`}
          </button>
        ))}
      </div>

      {/* 3-Panel NotebookLM Workspace */}
      <div className="grid gap-3 p-3 lg:h-[calc(100%-3.5rem)] lg:grid-cols-12 lg:p-3">
        {/* LEFT PANEL: SOURCES */}
        <section
          className={`flex flex-col rounded-[28px] border border-[#303134] bg-[#1f1f1f] overflow-hidden lg:col-span-3 ${
            mobilePanel === 'sources' ? 'flex min-h-[60vh]' : 'hidden lg:flex'
          }`}>
          <div className="flex items-center justify-between border-b border-[#f0f4f9] px-4 py-3.5">
            <h2 className="text-sm font-medium text-[#1f1f1f]">Sources</h2>
            <Link
              href="/courses/new"
              className="inline-flex items-center gap-1 rounded-full border border-[#e1e5ea] px-3 py-1 text-xs font-medium text-[#444746] hover:bg-[#f0f4f9] transition-colors">
              <Plus className="h-3.5 w-3.5" />
              Add
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {documents.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center px-4">
                <FileText className="h-8 w-8 text-[#c7d0db] mb-2" />
                <p className="text-xs text-[#5f6368]">No source files uploaded yet.</p>
              </div>
            ) : (
              documents.map(doc => (
                <label
                  key={doc.id}
                  className="flex cursor-pointer items-start gap-3 rounded-xl p-2.5 hover:bg-[#f8fafd] transition-colors">
                  <input
                    type="checkbox"
                    checked={!!selectedDocs[doc.id]}
                    onChange={() => toggleDoc(doc.id)}
                    className="mt-1 h-4 w-4 rounded accent-[#1a73e8]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-[#1f1f1f]">{doc.filename}</p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-[#5f6368]">
                      <span className="rounded bg-[#f0f4f9] px-1.5 py-0.5 font-medium uppercase">
                        {doc.file_type}
                      </span>
                      {doc.page_count && <span>{doc.page_count} pages</span>}
                      <span className="capitalize">· {doc.processing_status}</span>
                    </div>
                  </div>
                </label>
              ))
            )}
          </div>

          <div className="border-t border-[#f0f4f9] bg-[#f8fafd] px-4 py-2.5 text-xs text-[#5f6368]">
            {activeSourceCount} of {documents.length} source{documents.length !== 1 ? 's' : ''} selected
          </div>
        </section>

        {/* CENTER PANEL: NOTEBOOK GUIDE & CHAT */}
        <section
          className={`flex flex-col rounded-[28px] border border-[#303134] bg-[#111111] overflow-hidden lg:col-span-6 ${
            mobilePanel === 'chat' ? 'flex min-h-[65vh]' : 'hidden lg:flex'
          }`}>
          <div className="flex items-center justify-between border-b border-[#f0f4f9] px-5 py-3.5">
            <h2 className="text-sm font-medium text-[#1f1f1f]">Chat</h2>
            <span className="text-xs text-[#5f6368]">Grounded in {activeSourceCount} source{activeSourceCount !== 1 ? 's' : ''}</span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="rounded-2xl bg-[#f0f4f9] p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-[#1f1f1f]">
                <span className="text-lg">📘</span>
                <span>{course.title}</span>
              </div>
              <p className="text-xs leading-relaxed text-[#444746]">
                {course.description ||
                  `This notebook transforms your ${documents.length} uploaded source${documents.length !== 1 ? 's' : ''} into ${allLessons.length} visual lessons, quizzes, and flashcards.`}
              </p>

              {course.status === 'outline_ready' && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 border border-[#e1e5ea]">
                  <span className="text-xs font-medium text-[#b06000]">
                    Course outline is ready for review
                  </span>
                  <Link
                    href={`/courses/${course.id}/outline`}
                    className="rounded-full bg-[#1a73e8] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1557b0]">
                    Review outline
                  </Link>
                </div>
              )}

              {(course.status === 'processing' || course.status === 'created') && (
                <div className="flex items-center gap-2 text-xs text-[#1a73e8]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Analyzing your documents and identifying chapters…</span>
                </div>
              )}

              {course.status === 'generating' && (
                <div className="flex items-center gap-2 text-xs text-[#7627bb]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>
                    Generating lessons ({completedLessons.length}/{allLessons.length} ready) — you can watch completed lessons now.
                  </span>
                </div>
              )}

              {course.status === 'failed' && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 border border-[#f5c2c7]">
                  <span className="text-xs font-medium text-[#c5221f]">
                    Source processing did not complete.
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/courses/process', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ courseId: course.id }),
                      })
                      setCourse(prev => ({ ...prev, status: 'processing' }))
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#1a73e8] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1557b0]">
                    <RotateCcw className="h-3 w-3" />
                    Retry processing
                  </button>
                </div>
              )}
            </div>

            {messages.length === 0 ? (
              <div className="space-y-3 pt-2">
                <p className="text-xs font-medium text-[#5f6368]">Try asking about your sources</p>
                <div className="flex flex-wrap gap-2">
                  {starterPrompts.map(prompt => (
                    <button
                      key={prompt}
                      onClick={() => handleAsk(prompt)}
                      className="rounded-full border border-[#e1e5ea] bg-white px-3.5 py-2 text-xs text-[#1f1f1f] hover:border-[#1a73e8] hover:bg-[#e8f0fe]/50 transition-colors text-left">
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#e8f0fe] text-[#1f1f1f] rounded-br-sm'
                          : 'bg-[#f8fafd] border border-[#e1e5ea] text-[#1f1f1f] rounded-bl-sm'
                      }`}>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#e1e5ea] pt-2">
                          {msg.sources.map((s, si) => (
                            <span
                              key={si}
                              className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] text-[#5f6368] border border-[#e1e5ea]">
                              {s.filename}{s.page ? ` · p.${s.page}` : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {asking && (
                  <div className="flex items-center gap-2 text-xs text-[#5f6368]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1a73e8]" />
                    <span>Reading your sources…</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>

          {/* Bottom Prompt Input with Groq Whisper Voice Mic */}
          <div className="border-t border-[#f0f4f9] p-3">
            <div className="flex items-center gap-2 rounded-full border border-[#e1e5ea] bg-[#f8fafd] px-3 py-1.5 focus-within:border-[#1a73e8] focus-within:bg-white transition-colors">
              <button
                type="button"
                onClick={toggleVoiceRecording}
                disabled={transcribing}
                title={recording ? 'Stop recording' : 'Ask with voice (Whisper STT)'}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                  recording
                    ? 'bg-[#fce8e6] text-[#d93025]'
                    : 'text-[#5f6368] hover:bg-[#f0f4f9]'
                }`}>
                {transcribing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : recording ? (
                  <Square className="h-3.5 w-3.5" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAsk()}
                placeholder={recording ? 'Listening… click stop when done' : `Ask about ${activeSourceCount} source${activeSourceCount !== 1 ? 's' : ''}…`}
                className="flex-1 bg-transparent text-sm text-[#1f1f1f] placeholder-[#80868b] outline-none"
              />
              <button
                onClick={() => handleAsk()}
                disabled={asking || !input.trim()}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1a73e8] text-white hover:bg-[#1557b0] disabled:opacity-40 transition-colors"
                aria-label="Send message">
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: STUDIO */}
        <section
          className={`flex flex-col rounded-[28px] border border-[#303134] bg-[#1f1f1f] overflow-hidden lg:col-span-3 ${
            mobilePanel === 'studio' ? 'flex min-h-[65vh]' : 'hidden lg:flex'
          }`}>
          <div className="flex items-center justify-between border-b border-[#f0f4f9] px-5 py-3.5">
            <h2 className="text-sm font-medium text-[#1f1f1f]">Studio</h2>
            <span className="text-xs text-[#5f6368]">{completedLessons.length}/{allLessons.length} ready</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            <div className="grid grid-cols-2 gap-2.5">
              {firstWatchable ? (
                <Link
                  href={`/courses/${course.id}/lessons/${firstWatchable.id}`}
                  className="rounded-2xl border border-[#e1e5ea] bg-[#e8f0fe]/50 p-3.5 hover:border-[#1a73e8] transition-colors">
                  <Play className="h-4.5 w-4.5 text-[#1a73e8] mb-2" />
                  <p className="text-xs font-medium text-[#1f1f1f]">Video Lessons</p>
                  <p className="text-[11px] text-[#5f6368] mt-0.5">{completedLessons.length} ready to watch</p>
                </Link>
              ) : (
                <div className="rounded-2xl border border-[#e1e5ea] bg-[#f8fafd] p-3.5 opacity-75">
                  <Play className="h-4.5 w-4.5 text-[#5f6368] mb-2" />
                  <p className="text-xs font-medium text-[#1f1f1f]">Video Lessons</p>
                  <p className="text-[11px] text-[#5f6368] mt-0.5">{allLessons.length} planned</p>
                </div>
              )}

              <Link
                href="/flashcards"
                className="rounded-2xl border border-[#e1e5ea] bg-[#fef7e0]/50 p-3.5 hover:border-[#f9ab00] transition-colors">
                <Brain className="h-4.5 w-4.5 text-[#b06000] mb-2" />
                <p className="text-xs font-medium text-[#1f1f1f]">Flashcards</p>
                <p className="text-[11px] text-[#5f6368] mt-0.5">Spaced repetition</p>
              </Link>

              {firstWatchable ? (
                <Link
                  href={`/courses/${course.id}/lessons/${firstWatchable.id}?tab=quiz`}
                  className="rounded-2xl border border-[#e1e5ea] bg-[#e6f4ea]/50 p-3.5 hover:border-[#1e8e3e] transition-colors">
                  <HelpCircle className="h-4.5 w-4.5 text-[#137333] mb-2" />
                  <p className="text-xs font-medium text-[#1f1f1f]">Practice Quiz</p>
                  <p className="text-[11px] text-[#5f6368] mt-0.5">Optional &amp; skippable</p>
                </Link>
              ) : (
                <div className="rounded-2xl border border-[#e1e5ea] bg-[#f8fafd] p-3.5 opacity-75">
                  <HelpCircle className="h-4.5 w-4.5 text-[#5f6368] mb-2" />
                  <p className="text-xs font-medium text-[#1f1f1f]">Practice Quiz</p>
                  <p className="text-[11px] text-[#5f6368] mt-0.5">Generated with lessons</p>
                </div>
              )}

              {course.status === 'outline_ready' ? (
                <Link
                  href={`/courses/${course.id}/outline`}
                  className="rounded-2xl border border-[#f9ab00] bg-[#fef7e0] p-3.5 hover:bg-[#fef3c7] transition-colors">
                  <Layers className="h-4.5 w-4.5 text-[#b06000] mb-2" />
                  <p className="text-xs font-medium text-[#1f1f1f]">Course Outline</p>
                  <p className="text-[11px] text-[#b06000] mt-0.5">Tap to customize</p>
                </Link>
              ) : (
                <Link
                  href="/doubt-solver"
                  className="rounded-2xl border border-[#e1e5ea] bg-[#f3e8fd]/50 p-3.5 hover:border-[#9333ea] transition-colors">
                  <BookOpen className="h-4.5 w-4.5 text-[#7627bb] mb-2" />
                  <p className="text-xs font-medium text-[#1f1f1f]">Study Assistant</p>
                  <p className="text-[11px] text-[#5f6368] mt-0.5">Deep explanations</p>
                </Link>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-medium uppercase tracking-wider text-[#5f6368]">
                Visual Lessons ({allLessons.length})
              </h3>

              {chapters.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#e1e5ea] p-6 text-center text-xs text-[#5f6368]">
                  Lessons will appear here once your sources are processed.
                </div>
              ) : (
                chapters.map((chapter, ci) => (
                  <div key={chapter.id} className="rounded-2xl border border-[#e1e5ea] overflow-hidden">
                    <div className="bg-[#f8fafd] px-3.5 py-2.5 border-b border-[#f0f4f9] flex items-center justify-between">
                      <span className="text-xs font-medium text-[#1f1f1f] truncate">
                        {ci + 1}. {chapter.title}
                      </span>
                      <span className="text-[11px] text-[#5f6368] shrink-0 ml-2">
                        {chapter.lessons?.length ?? 0}
                      </span>
                    </div>
                    <div className="divide-y divide-[#f0f4f9]">
                      {[...(chapter.lessons ?? [])]
                        .sort((a, b) => a.position - b.position)
                        .map(lesson => {
                          const watchable = lesson.generation_status === 'completed'
                          const failed = lesson.generation_status === 'failed'
                          const row = (
                            <div className="flex items-center gap-3 px-3.5 py-2.5">
                              <LessonStatusIcon status={lesson.generation_status} />
                              <div className="min-w-0 flex-1">
                                <p className={`truncate text-xs font-medium ${watchable ? 'text-[#1f1f1f]' : 'text-[#5f6368]'}`}>
                                  {lesson.title}
                                </p>
                                <p className="text-[11px] text-[#80868b] capitalize">
                                  {watchable && lesson.duration > 0
                                    ? `${Math.floor(lesson.duration / 60)}:${(lesson.duration % 60).toString().padStart(2, '0')}`
                                    : lesson.generation_status.replace('_', ' ')}
                                </p>
                              </div>
                              {watchable && <ChevronRight className="h-4 w-4 text-[#80868b] shrink-0" />}
                              {failed && (
                                <button
                                  type="button"
                                  onClick={() => handleRetryLesson(lesson.id)}
                                  disabled={retryingId === lesson.id}
                                  className="inline-flex items-center gap-1 rounded-full bg-[#fce8e6] px-2.5 py-1 text-[11px] font-medium text-[#c5221f] hover:bg-[#fad2cf]">
                                  <RotateCcw className="h-3 w-3" />
                                  Retry
                                </button>
                              )}
                            </div>
                          )
                          return watchable ? (
                            <div key={lesson.id} className="group flex items-center hover:bg-[#f8fafd] transition-colors">
                              <Link href={`/courses/${course.id}/lessons/${lesson.id}`} className="min-w-0 flex-1">
                                {row}
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleRetryLesson(lesson.id)}
                                disabled={retryingId === lesson.id}
                                className="mr-3 inline-flex shrink-0 items-center gap-1 rounded-full border border-[#e1e5ea] px-2.5 py-1 text-[10px] text-[#5f6368] opacity-100 hover:text-[#1a73e8] disabled:opacity-50 lg:opacity-0 lg:group-hover:opacity-100"
                                aria-label={`Regenerate video for ${lesson.title}`}>
                                {retryingId === lesson.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                                <span>{retryingId === lesson.id ? 'Building' : 'Rebuild'}</span>
                              </button>
                            </div>
                          ) : (
                            <div key={lesson.id}>{row}</div>
                          )
                        })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function CourseStatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    created: 'bg-[#e8f0fe] text-[#1a73e8]',
    processing: 'bg-[#e8f0fe] text-[#1a73e8]',
    outline_ready: 'bg-[#fef7e0] text-[#b06000]',
    generating: 'bg-[#f3e8fd] text-[#7627bb]',
    ready: 'bg-[#e6f4ea] text-[#137333]',
    failed: 'bg-[#fce8e6] text-[#c5221f]',
  }
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${styles[status] ?? 'bg-[#f0f4f9] text-[#5f6368]'}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

function LessonStatusIcon({ status }: { status: string }) {
  if (status === 'completed') {
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1e8e3e]" />
  }
  if (status === 'failed') {
    return <AlertCircle className="h-4 w-4 shrink-0 text-[#d93025]" />
  }
  if (status === 'queued') {
    return <Clock className="h-4 w-4 shrink-0 text-[#80868b]" />
  }
  return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#1a73e8]" />
}
