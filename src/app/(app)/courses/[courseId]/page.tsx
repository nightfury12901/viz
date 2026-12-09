import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { NotebookWorkspace } from '@/components/notebook/notebook-workspace'
import type { Chapter, Lesson } from '@/types'

export const instant = false

export default async function CourseDetailPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: course } = await supabase
    .from('courses')
    .select('*')
    .eq('id', courseId)
    .eq('user_id', user.id)
    .single()

  if (!course) notFound()

  const [{ data: chapters }, { data: documents }] = await Promise.all([
    supabase.from('chapters').select('*, lessons(*)').eq('course_id', course.id).order('position'),
    supabase.from('documents').select('*').eq('course_id', course.id),
  ])

  return (
    <NotebookWorkspace
      course={course}
      documents={documents ?? []}
      chapters={(chapters as (Chapter & { lessons: Lesson[] })[]) ?? []}
    />
  )
}
