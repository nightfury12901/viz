import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createAIProvider } from '@/lib/ai/provider'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { courseId } = await req.json()

    const { data: course } = await supabase.from('courses').select('*').eq('id', courseId).eq('user_id', user.id).single()
    if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

    // Get all lessons that need generation
    const { data: chapters } = await supabase.from('chapters').select('*, lessons(*)').eq('course_id', courseId).order('position')
    if (!chapters) return NextResponse.json({ error: 'No chapters' }, { status: 400 })

    const ai = createAIProvider()
    const adminSupabase = createAdminClient()

    // Update total lessons count
    const totalLessons = chapters.reduce((acc, ch) => acc + (ch.lessons?.length ?? 0), 0)
    await adminSupabase.from('courses').update({ total_lessons: totalLessons }).eq('id', courseId)

    // Start generating lessons in background (fire and forget)
    // In production, this would be pushed to a BullMQ queue
    generateLessonsAsync(courseId, chapters, course.title, ai, adminSupabase).catch(console.error)

    return NextResponse.json({ success: true, totalLessons })
  } catch (error) {
    console.error('[Generate API]', error)
    return NextResponse.json({ error: 'Generation failed' }, { status: 500 })
  }
}

async function generateLessonsAsync(
  courseId: string,
  chapters: any[],
  courseTitle: string,
  ai: ReturnType<typeof createAIProvider>,
  supabase: any
) {
  for (const chapter of chapters) {
    for (const lesson of (chapter.lessons ?? [])) {
      try {
        // Update status
        await supabase.from('lessons').update({ generation_status: 'processing' }).eq('id', lesson.id)

        const lessonRequest = {
          title: lesson.title,
          description: lesson.description ?? '',
          content: `Topic: ${lesson.title}. Chapter: ${chapter.title}. Course: ${courseTitle}`,
          courseTitle,
          sourceReferences: []
        }

        // Generate script
        const script = await ai.generateLessonScript(lessonRequest)
        await supabase.from('lessons').update({
          lesson_script: script,
          learning_objectives: script.objectives,
          generation_status: 'script_generated'
        }).eq('id', lesson.id)

        // Generate flashcards
        const flashcards = await ai.generateFlashcards(lessonRequest)
        for (const card of flashcards) {
          await supabase.from('flashcards').insert({
            lesson_id: lesson.id,
            front: card.front,
            back: card.back,
            card_type: card.card_type
          })
        }

        // Generate quiz
        const questions = await ai.generateQuiz(lessonRequest)
        await supabase.from('quizzes').insert({
          lesson_id: lesson.id,
          title: `${lesson.title} Quiz`,
          questions
        })

        // Generate revision notes
        const revisionNotes = await ai.generateRevisionNotes(lessonRequest)
        await supabase.from('revision_notes').insert({
          lesson_id: lesson.id,
          content: revisionNotes
        })

        // For mock mode, set a demo video URL immediately
        // In production, this would trigger Remotion rendering
        const useMockVideo = process.env.USE_MOCK_VIDEO === 'true'
        if (useMockVideo) {
          await supabase.from('lessons').update({
            generation_status: 'completed',
            video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
            duration: 180
          }).eq('id', lesson.id)

          // Update course completed count
          const { data: completedLessons } = await supabase
            .from('lessons')
            .select('id', { count: 'exact' })
            .eq('generation_status', 'completed')
            .in('chapter_id', chapters.map(ch => ch.id))

          await supabase.from('courses').update({
            status: 'generating',
            completed_lessons: completedLessons?.length ?? 0
          }).eq('id', courseId)
        } else {
          await supabase.from('lessons').update({
            generation_status: 'rendering'
          }).eq('id', lesson.id)
        }
      } catch (err) {
        console.error(`[Generate] Lesson ${lesson.id} failed:`, err)
        await supabase.from('lessons').update({ generation_status: 'failed' }).eq('id', lesson.id)
      }
    }
  }

  // Check if all done
  const { data: pendingLessons } = await supabase
    .from('lessons')
    .select('id')
    .neq('generation_status', 'completed')
    .neq('generation_status', 'failed')
    .in('chapter_id', chapters.map(ch => ch.id))

  if (!pendingLessons?.length) {
    await supabase.from('courses').update({ status: 'ready' }).eq('id', courseId)
  }
}
