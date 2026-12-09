import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateCourseLessonsInBackground } from '@/lib/courses/lesson-generator'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { courseId } = await req.json()

    const { data: course } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .eq('user_id', user.id)
      .single()
    if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

    const { data: chapters } = await supabase
      .from('chapters')
      .select('*, lessons(*)')
      .eq('course_id', courseId)
      .order('position')
    if (!chapters) return NextResponse.json({ error: 'No chapters' }, { status: 400 })

    const admin = createAdminClient()
    const { data: documents } = await admin
      .from('documents')
      .select('id, filename, extracted_content')
      .eq('course_id', courseId)

    const totalLessons = chapters.reduce((acc, ch) => acc + (ch.lessons?.length ?? 0), 0)
    await admin.from('courses').update({ total_lessons: totalLessons, status: 'generating' }).eq('id', courseId)

    // Zero-Redis background runner for testing phase (swappable with BullMQ later)
    generateCourseLessonsInBackground({
      userId: user.id,
      courseId,
      courseTitle: course.title,
      educationLevel: course.education_level,
      chapters,
      documents: documents ?? [],
    }).catch(console.error)

    return NextResponse.json({ success: true, totalLessons })
  } catch (error) {
    console.error('[Generate API]', error)
    return NextResponse.json({ error: 'Generation failed' }, { status: 500 })
  }
}
