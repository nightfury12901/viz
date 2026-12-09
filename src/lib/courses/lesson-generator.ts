import fs from 'node:fs/promises'
import path from 'node:path'
import { createAdminClient } from '@/lib/supabase/admin'
import { createAIProvider } from '@/lib/ai/provider'
import { renderLessonVideo } from '@/lib/video/provider'
import { createPedagogyPlan, evaluateLessonQuality, validateLessonScript } from '@/lib/video/pedagogy'
import type { LessonRequest } from '@/lib/ai/provider'

export async function generateSingleLesson({
  userId,
  courseId,
  courseTitle,
  chapterTitle,
  lesson,
  sourceContext,
  sourceReferences,
  educationLevel,
}: {
  userId: string
  courseId: string
  courseTitle: string
  chapterTitle: string
  lesson: { id: string; title: string; description?: string | null }
  sourceContext: string
  sourceReferences: { document_id: string; filename: string; page?: number }[]
  educationLevel?: string | null
}) {
  const admin = createAdminClient()
  const ai = createAIProvider()

  try {
    await admin.from('lessons').update({ generation_status: 'processing' }).eq('id', lesson.id)

    const lessonRequest: LessonRequest = {
      title: lesson.title,
      description: lesson.description ?? '',
      content: `Course: ${courseTitle}\nChapter: ${chapterTitle}\nTopic: ${lesson.title}\n\n${sourceContext}`,
      courseTitle,
      educationLevel: educationLevel ?? undefined,
      sourceReferences: sourceReferences.map(r => ({ filename: r.filename, pages: r.page ? `${r.page}` : '1+' })),
    }

    lessonRequest.pedagogyPlan = createPedagogyPlan(lessonRequest)
    let script = await ai.generateLessonScript(lessonRequest)
    try {
      validateLessonScript(script)
      let quality = evaluateLessonQuality(script)
      if (quality.issues.length) {
        console.warn(`[Pedagogy] Regenerating ${lesson.title}: ${quality.issues.join(' ')}`)
        script = await ai.generateLessonScript({ ...lessonRequest, qualityFeedback: quality.issues })
        validateLessonScript(script)
        quality = evaluateLessonQuality(script)
      }
      if (quality.issues.length) throw new Error(`Lesson quality gate failed (${quality.score}/100): ${quality.issues.join(' ')}`)
      console.info(`[Pedagogy] ${lesson.title}: quality ${quality.score}/100, ${quality.meaningful_events} meaningful visual events`)
    } catch (error) {
      throw new Error(`Pedagogical quality gate: ${error instanceof Error ? error.message : 'invalid lesson plan'}`)
    }
    await admin
      .from('lessons')
      .update({
        lesson_script: script,
        learning_objectives: script.objectives || [],
        source_references: sourceReferences,
        generation_status: 'script_generated',
      })
      .eq('id', lesson.id)

    await admin.from('flashcards').delete().eq('lesson_id', lesson.id)
    await admin.from('quizzes').delete().eq('lesson_id', lesson.id)
    await admin.from('revision_notes').delete().eq('lesson_id', lesson.id)

    const [flashcards, questions, revisionNotes] = await Promise.all([
      ai.generateFlashcards(lessonRequest),
      ai.generateQuiz(lessonRequest),
      ai.generateRevisionNotes(lessonRequest),
    ])

    if (flashcards.length > 0) {
      await admin.from('flashcards').insert(
        flashcards.map(card => ({
          lesson_id: lesson.id,
          front: card.front,
          back: card.back,
          card_type: card.card_type,
        }))
      )
    }

    await admin.from('quizzes').insert({
      lesson_id: lesson.id,
      title: `${lesson.title} Quiz`,
      questions,
    })

    await admin.from('revision_notes').insert({
      lesson_id: lesson.id,
      content: revisionNotes,
    })

    await admin.from('lessons').update({ generation_status: 'rendering' }).eq('id', lesson.id)

    const rendered = await renderLessonVideo({
      lessonId: lesson.id,
      courseTitle,
      script,
    })

    if (rendered.isMock) {
      await admin
        .from('lessons')
        .update({
          generation_status: 'completed',
          video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
          duration: rendered.durationSeconds,
        })
        .eq('id', lesson.id)
    } else {
      const mp4Buffer = await fs.readFile(rendered.localMp4Path)
      const storagePath = `${userId}/${courseId}/${lesson.id}.mp4`
      const { error: uploadErr } = await admin.storage.from('videos').upload(storagePath, mp4Buffer, {
        contentType: 'video/mp4',
        upsert: true,
      })

      await fs.rm(path.dirname(rendered.localMp4Path), { recursive: true, force: true }).catch(() => {})

      if (uploadErr) {
        throw new Error(`Video upload failed: ${uploadErr.message}`)
      }

      await admin
        .from('lessons')
        .update({
          generation_status: 'completed',
          video_url: `/api/lessons/${lesson.id}/video`,
          duration: rendered.durationSeconds,
        })
        .eq('id', lesson.id)
    }
  } catch (err) {
    console.error(`[Generate] Lesson ${lesson.id} failed:`, err)
    await admin.from('lessons').update({ generation_status: 'failed' }).eq('id', lesson.id)
  }
}

export async function generateCourseLessonsInBackground({
  userId,
  courseId,
  courseTitle,
  chapters,
  documents,
  educationLevel,
}: {
  userId: string
  courseId: string
  courseTitle: string
  chapters: any[]
  documents: any[]
  educationLevel?: string | null
}) {
  const admin = createAdminClient()

  const sourceContext = documents
    .map(doc => {
      const pages = doc.extracted_content?.pages as { page: number; text: string }[] | undefined
      const text = pages ? pages.map(p => `[p.${p.page}] ${p.text}`).join('\n') : ''
      return `=== ${doc.filename} ===\n${text.slice(0, 4000)}`
    })
    .join('\n\n')

  const sourceReferences = documents.map(d => ({
    document_id: d.id,
    filename: d.filename,
    page: 1,
  }))

  const chapterIds = chapters.map(ch => ch.id)

  for (const chapter of chapters) {
    const sortedLessons = [...(chapter.lessons ?? [])].sort((a, b) => a.position - b.position)
    for (const lesson of sortedLessons) {
      await generateSingleLesson({
        userId,
        courseId,
        courseTitle,
        chapterTitle: chapter.title,
        lesson,
        sourceContext,
        sourceReferences,
        educationLevel,
      })

      const { count } = await admin
        .from('lessons')
        .select('id', { count: 'exact', head: true })
        .eq('generation_status', 'completed')
        .in('chapter_id', chapterIds)

      await admin.from('courses').update({ completed_lessons: count ?? 0 }).eq('id', courseId)
    }
  }

  const { data: pendingLessons } = await admin
    .from('lessons')
    .select('id')
    .neq('generation_status', 'completed')
    .neq('generation_status', 'failed')
    .in('chapter_id', chapterIds)

  if (!pendingLessons?.length) {
    await admin.from('courses').update({ status: 'ready' }).eq('id', courseId)
  }
}
