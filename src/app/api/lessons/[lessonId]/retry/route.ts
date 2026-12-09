import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateSingleLesson } from '@/lib/courses/lesson-generator'

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  try {
    const { lessonId } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: lesson } = await supabase
      .from('lessons')
      .select('*, chapters!inner(id, title, course_id, courses!inner(id, title, user_id, education_level))')
      .eq('id', lessonId)
      .single()

    if (!lesson) return NextResponse.json({ error: 'Lesson not found' }, { status: 404 })

    const chapter = lesson.chapters as unknown as {
      id: string
      title: string
      course_id: string
      courses: { id: string; title: string; user_id: string; education_level?: string | null }
    }

    if (chapter.courses.user_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const admin = createAdminClient()
    const { data: documents } = await admin
      .from('documents')
      .select('id, filename, extracted_content')
      .eq('course_id', chapter.course_id)

    const sourceContext = (documents ?? [])
      .map(doc => {
        const pages = doc.extracted_content?.pages as { page: number; text: string }[] | undefined
        const text = pages ? pages.map(p => `[p.${p.page}] ${p.text}`).join('\n') : ''
        return `=== ${doc.filename} ===\n${text.slice(0, 4000)}`
      })
      .join('\n\n')

    const sourceReferences = (documents ?? []).map(d => ({
      document_id: d.id,
      filename: d.filename,
      page: 1,
    }))

    generateSingleLesson({
      userId: user.id,
      courseId: chapter.course_id,
      courseTitle: chapter.courses.title,
      educationLevel: chapter.courses.education_level,
      chapterTitle: chapter.title,
      lesson: { id: lesson.id, title: lesson.title, description: lesson.description },
      sourceContext,
      sourceReferences,
    }).catch(console.error)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Lesson Retry API]', error)
    return NextResponse.json({ error: 'Retry failed' }, { status: 500 })
  }
}
