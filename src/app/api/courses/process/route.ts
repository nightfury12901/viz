import { NextRequest, NextResponse } from 'next/server'
import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createAIProvider, type DocumentSummary } from '@/lib/ai/provider'

const execFileAsync = promisify(execFile)

interface ExtractionOutput {
  page_count: number
  pages: { page: number; text: string; headings?: string[]; has_ocr?: boolean; formulas?: string[] }[]
  headings: string[]
  topics: string[]
  metadata: Record<string, string>
}

export async function POST(req: NextRequest) {
  let courseIdForError: string | undefined
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { courseId } = await req.json()
    courseIdForError = courseId

    const { data: course } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .eq('user_id', user.id)
      .single()
    if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

    const { data: documents } = await supabase.from('documents').select('*').eq('course_id', courseId)
    if (!documents?.length) return NextResponse.json({ error: 'No documents' }, { status: 400 })

    const admin = createAdminClient()
    await admin.from('courses').update({ status: 'processing' }).eq('id', courseId)
    await admin.from('documents').update({ processing_status: 'processing' }).eq('course_id', courseId)

    const tempDir = path.join(os.tmpdir(), `learnify-extract-${courseId}-${Date.now()}`)
    await fs.mkdir(tempDir, { recursive: true })

    const docSummaries: DocumentSummary[] = []
    const scriptPath = path.join(process.cwd(), 'scripts', 'extract_document.py')

    try {
      for (const doc of documents) {
        try {
          let extracted: ExtractionOutput | null = doc.extracted_content as ExtractionOutput | null

          if (!extracted) {
            const { data: fileBlob, error: dlErr } = await admin.storage
              .from('documents')
              .download(doc.storage_path)

            if (dlErr || !fileBlob) {
              throw new Error(dlErr?.message || `Failed to download ${doc.filename}`)
            }

            const localFile = path.join(tempDir, doc.filename)
            const arrayBuf = await fileBlob.arrayBuffer()
            await fs.writeFile(localFile, Buffer.from(arrayBuf))

            const { stdout } = await execFileAsync('python', [scriptPath, localFile, doc.file_type], {
              maxBuffer: 25 * 1024 * 1024,
            })

            extracted = JSON.parse(stdout) as ExtractionOutput
          }

          await admin
            .from('documents')
            .update({
              processing_status: 'completed',
              page_count: extracted.page_count || 1,
              extracted_content: extracted,
            })
            .eq('id', doc.id)

          const combinedText = (extracted.pages || [])
            .map(p => `[Page/Slide ${p.page}]\n${p.text}`)
            .join('\n\n')

          docSummaries.push({
            filename: doc.filename,
            content: combinedText || `Document ${doc.filename}`,
            pageCount: extracted.page_count || 1,
          })
        } catch (docErr) {
          console.error(`[Process API] Document ${doc.filename} failed:`, docErr)
          await admin.from('documents').update({ processing_status: 'failed' }).eq('id', doc.id)
        }
      }
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {})
    }

    if (!docSummaries.length) {
      await admin.from('courses').update({ status: 'failed' }).eq('id', courseId)
      return NextResponse.json({ error: 'All documents failed extraction' }, { status: 500 })
    }

    const ai = createAIProvider()
    const outlineResult = await ai.generateCourseOutline(docSummaries)

    for (let ci = 0; ci < outlineResult.chapters.length; ci++) {
      const ch = outlineResult.chapters[ci]
      const { data: chapter } = await admin
        .from('chapters')
        .insert({
          course_id: courseId,
          title: ch.title,
          description: ch.description,
          position: ci,
        })
        .select()
        .single()

      if (!chapter) continue

      for (let li = 0; li < ch.lessons.length; li++) {
        const l = ch.lessons[li]
        await admin.from('lessons').insert({
          chapter_id: chapter.id,
          title: l.title,
          description: l.description,
          duration: l.estimated_duration || 180,
          generation_status: 'queued',
          position: li,
          source_references: docSummaries.map(d => ({ filename: d.filename })),
        })
      }
    }

    await admin.from('courses').update({ status: 'outline_ready' }).eq('id', courseId)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Process API]', error)
    if (courseIdForError) {
      try {
        const admin = createAdminClient()
        await admin.from('courses').update({ status: 'failed' }).eq('id', courseIdForError)
      } catch {
        // ignore secondary error
      }
    }
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 })
  }
}
