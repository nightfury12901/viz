import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAIProvider } from '@/lib/ai/provider'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { lessonId } = await req.json()

    const { data: lesson } = await supabase.from('lessons').select('*, chapters(course_id, courses(user_id, title))').eq('id', lessonId).single()
    if (!lesson) return NextResponse.json({ error: 'Lesson not found' }, { status: 404 })

    const ai = createAIProvider()
    const explanation = await ai.generateAlternativeExplanation(lesson.lesson_script ?? {
      title: lesson.title,
      introduction: '',
      objectives: [],
      scenes: [],
      summary: '',
      key_concepts: [],
      real_world_examples: [],
      definitions: []
    })

    return NextResponse.json({ explanation })
  } catch (error) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
