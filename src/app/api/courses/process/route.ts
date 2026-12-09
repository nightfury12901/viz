import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAIProvider } from '@/lib/ai/provider'
import type { DocumentSummary } from '@/lib/ai/provider'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { courseId } = await req.json()

    // Verify ownership
    const { data: course } = await supabase.from('courses').select('*').eq('id', courseId).eq('user_id', user.id).single()
    if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

    // Get documents
    const { data: documents } = await supabase.from('documents').select('*').eq('course_id', courseId)
    if (!documents?.length) return NextResponse.json({ error: 'No documents' }, { status: 400 })

    // Update status
    await supabase.from('courses').update({ status: 'processing' }).eq('id', courseId)
    await supabase.from('documents').update({ processing_status: 'processing' }).eq('course_id', courseId)

    // Process documents (in production, use signed URLs; here use content from DB or mock)
    const docSummaries: DocumentSummary[] = documents.map(doc => ({
      filename: doc.filename,
      content: doc.extracted_content
        ? JSON.stringify(doc.extracted_content).slice(0, 5000)
        : `Document: ${doc.filename}. This is a study material for the course "${course.title}". It contains educational content covering key topics and concepts.`,
      pageCount: doc.page_count ?? 50
    }))

    const ai = createAIProvider()

    // Generate outline
    const outlineResult = await ai.generateCourseOutline(docSummaries)

    // Save chapters and lessons to DB
    for (let ci = 0; ci < outlineResult.chapters.length; ci++) {
      const ch = outlineResult.chapters[ci]
      const { data: chapter } = await supabase.from('chapters').insert({
        course_id: courseId,
        title: ch.title,
        description: ch.description,
        position: ci
      }).select().single()

      if (!chapter) continue

      for (let li = 0; li < ch.lessons.length; li++) {
        const l = ch.lessons[li]
        await supabase.from('lessons').insert({
          chapter_id: chapter.id,
          title: l.title,
          description: l.description,
          duration: l.estimated_duration,
          generation_status: 'queued',
          position: li
        })
      }
    }

    // Mark documents as processed
    await supabase.from('documents').update({ processing_status: 'completed' }).eq('course_id', courseId)

    // Update course status to outline ready
    await supabase.from('courses').update({ status: 'outline_ready' }).eq('id', courseId)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Process API]', error)
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 })
  }
}
