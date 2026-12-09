import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const groqKey = process.env.GROQ_API_KEY
    if (!groqKey || groqKey.startsWith('your_')) {
      return NextResponse.json({ error: 'GROQ_API_KEY not configured for Whisper STT' }, { status: 500 })
    }

    const formData = await req.formData()
    const audioFile = formData.get('audio')
    if (!audioFile || !(audioFile instanceof Blob)) {
      return NextResponse.json({ error: 'Missing audio file' }, { status: 400 })
    }

    const groqForm = new FormData()
    groqForm.append('file', audioFile, 'question.webm')
    groqForm.append('model', process.env.GROQ_STT_MODEL || 'whisper-large-v3-turbo')
    groqForm.append('response_format', 'json')

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
      },
      body: groqForm,
    })

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: `Whisper STT failed: ${err}` }, { status: 502 })
    }

    const data = await res.json()
    return NextResponse.json({ text: data.text ?? '' })
  } catch (error) {
    console.error('[Transcribe API]', error)
    return NextResponse.json({ error: 'Transcription failed' }, { status: 500 })
  }
}
