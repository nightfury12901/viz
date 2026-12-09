import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAIProvider } from '@/lib/ai/provider'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { question, courseId, lessonId } = await req.json()

    // Get course info for context
    const { data: course } = await supabase.from('courses').select('*').eq('id', courseId).eq('user_id', user.id).single()
    if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

    let lessonTitle: string | undefined
    let documentContent = `Course: ${course.title}`

    if (lessonId) {
      const { data: lesson } = await supabase.from('lessons').select('title, lesson_script').eq('id', lessonId).single()
      lessonTitle = lesson?.title
      if (lesson?.lesson_script) {
        documentContent += `\nLesson: ${lesson.title}\nContent: ${JSON.stringify(lesson.lesson_script).slice(0, 2000)}`
      }
    }

    // Get some document content for grounding
    const { data: docs } = await supabase.from('documents').select('filename, extracted_content').eq('course_id', courseId).limit(2)
    if (docs) {
      docs.forEach(doc => {
        if (doc.extracted_content) {
          documentContent += `\n\nDocument: ${doc.filename}\n${JSON.stringify(doc.extracted_content).slice(0, 1000)}`
        }
      })
    }

    const ai = createAIProvider()
    const response = await ai.answerQuestion({
      question,
      courseTitle: course.title,
      lessonTitle,
      documentContent
    })

    // Save conversation
    await supabase.from('ai_conversations').insert({
      user_id: user.id,
      course_id: courseId,
      lesson_id: lessonId ?? null,
      messages: [
        { role: 'user', content: question, timestamp: new Date().toISOString() },
        { role: 'assistant', content: response.answer, timestamp: new Date().toISOString(), sources: response.sources }
      ]
    })

    return NextResponse.json(response)
  } catch (error) {
    console.error('[Ask AI]', error)
    return NextResponse.json({ error: 'AI request failed' }, { status: 500 })
  }
}
