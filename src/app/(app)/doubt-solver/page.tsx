'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Send, Loader2, Sparkles, Mic, Square } from 'lucide-react'

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export default function DoubtSolverPage() {
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([])
  const [selectedCourse, setSelectedCourse] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        supabase.from('courses').select('id, title').eq('user_id', user.id).then(({ data }) => {
          setCourses(data ?? [])
          if (data?.[0]) setSelectedCourse(data[0].id)
        })
      }
    })
  }, [supabase])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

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

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim()
    if (!query || !selectedCourse || loading) return

    setMessages(prev => [...prev, { role: 'user', content: query, timestamp: new Date().toISOString() }])
    if (!textOverride) setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: query, courseId: selectedCourse }),
      })
      const data = await res.json()
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer ?? 'Sorry, I could not find an answer.',
          timestamp: new Date().toISOString(),
        },
      ])
    } catch {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: 'Sorry, there was an error. Please try again.', timestamp: new Date().toISOString() },
      ])
    } finally {
      setLoading(false)
    }
  }

  const suggestedQuestions = [
    'Explain this concept in simpler terms',
    'Give me a real-world analogy',
    'Compare the key ideas in this notebook',
    'What formulas or definitions should I focus on?',
  ]

  return (
    <div className="mx-auto flex max-w-3xl flex-col h-[calc(100vh-8.5rem)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-normal text-[#1f1f1f]">Ask AI</h1>
          <p className="text-sm text-[#5f6368]">Type or speak your question — grounded in your uploaded notebook sources</p>
        </div>
        <select
          value={selectedCourse}
          onChange={e => setSelectedCourse(e.target.value)}
          className="rounded-full border border-[#e1e5ea] bg-white px-4 py-2 text-sm text-[#1f1f1f] outline-none focus:border-[#1a73e8]">
          <option value="">Select a notebook</option>
          {courses.map(c => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto rounded-2xl border border-[#e1e5ea] bg-white p-5 space-y-4">
        {!messages.length ? (
          <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-medium text-[#1f1f1f]">Ask anything about your notebook</h3>
              <p className="mt-1 text-xs text-[#5f6368]">Pick a prompt below, type, or use the mic button</p>
            </div>
            <div className="grid w-full max-w-md gap-2 sm:grid-cols-2">
              {suggestedQuestions.map(q => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  disabled={!selectedCourse}
                  className="rounded-2xl border border-[#e1e5ea] bg-[#f8fafd] p-3 text-left text-xs text-[#444746] hover:border-[#1a73e8] hover:bg-[#e8f0fe]/40 transition-colors disabled:opacity-50">
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#e8f0fe] text-[#1f1f1f] rounded-br-sm'
                      : 'bg-[#f8fafd] border border-[#e1e5ea] text-[#1f1f1f] rounded-bl-sm'
                  }`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#5f6368]">
                <Loader2 className="h-4 w-4 animate-spin text-[#1a73e8]" />
                Thinking…
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-full border border-[#e1e5ea] bg-white px-3 py-2">
        <button
          type="button"
          onClick={toggleVoiceRecording}
          disabled={!selectedCourse || transcribing}
          title={recording ? 'Stop recording' : 'Voice question (Whisper STT)'}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 ${
            recording ? 'bg-[#fce8e6] text-[#d93025]' : 'text-[#5f6368] hover:bg-[#f0f4f9]'
          }`}>
          {transcribing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : recording ? (
            <Square className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </button>
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
          placeholder={
            recording
              ? 'Listening… click stop when done'
              : selectedCourse
              ? 'Ask a question about your sources…'
              : 'Create or select a notebook first…'
          }
          disabled={!selectedCourse}
          className="flex-1 bg-transparent text-sm text-[#1f1f1f] placeholder-[#80868b] outline-none disabled:opacity-50"
        />
        <button
          onClick={() => sendMessage()}
          disabled={loading || !input.trim() || !selectedCourse}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1a73e8] text-white hover:bg-[#1557b0] disabled:opacity-40 transition-colors">
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
