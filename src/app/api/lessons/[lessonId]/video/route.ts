import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(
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
      .select('id, chapters!inner(course_id, courses!inner(id, user_id))')
      .eq('id', lessonId)
      .single()

    if (!lesson) return NextResponse.json({ error: 'Lesson not found' }, { status: 404 })

    const chapterInfo = lesson.chapters as unknown as { course_id: string; courses: { user_id: string } }
    if (chapterInfo.courses.user_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const storagePath = `${user.id}/${chapterInfo.course_id}/${lessonId}.mp4`
    const admin = createAdminClient()
    const { data, error } = await admin.storage.from('videos').createSignedUrl(storagePath, 3600)

    if (error || !data?.signedUrl) {
      return NextResponse.json({ error: 'Video file not available' }, { status: 404 })
    }

    return NextResponse.redirect(data.signedUrl)
  } catch (error) {
    console.error('[Lesson Video API]', error)
    return NextResponse.json({ error: 'Failed to load video' }, { status: 500 })
  }
}
