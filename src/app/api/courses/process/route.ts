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

function hasUsableExtractedText(extracted: ExtractionOutput | null): extracted is ExtractionOutput {
  if (!extracted?.pages?.length) return false
  const body = extracted.pages.map(page => page.text
    .replace(/thehelpers\.tech/gi, '')
    .replace(/study resources for every semester/gi, '')
    .replace(/original\s+.*?respective owners/gi, '')
    .replace(/\b\d+\s*\/\s*\d+\b/g, '')
  ).join('\n')
  const words = body.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []
  const uniqueWordRatio = words.length ? new Set(words).size / words.length : 0
  return body.trim().length >= 180 && new Set(words).size >= 20 && uniqueWordRatio >= 0.05
}

function fallbackCourseOutline(documents: DocumentSummary[]) {
  return {
    chapters: documents.map((document, documentIndex) => {
      const candidates = [...(document.headings ?? []), ...(document.topics ?? [])]
        .map(topic => topic.trim())
        .filter(topic => topic.length >= 4 && !/thehelpers\.tech|study resources for every semester|original .*respective owners/i.test(topic))
      const uniqueTopics = [...new Set(candidates)]
      const unitHeading = uniqueTopics.find(topic => /^(unit|chapter|module|section|part)\s*\d+/i.test(topic))
      const chapterTitle = unitHeading || document.filename.replace(/\.[^.]+$/, '') || `Source ${documentIndex + 1}`
      const lessonTopics = uniqueTopics.filter(topic => topic !== unitHeading && !/^computer networks?\s*[-–]/i.test(topic))
      const textTopics = (document.content.match(/\b(?:IPv4|IPv6|addressing|subnetting|routing|network devices|classful|classless|VLSM|FLSM|NAT|supernetting)\b/gi) ?? [])
      const lessons = [...new Set([...lessonTopics, ...textTopics])].slice(0, 30).map(topic => ({
        title: topic,
        description: `Understand ${topic} from ${document.filename}.`,
        estimated_duration: 180,
      }))
      return {
        title: chapterTitle,
        description: `Topics extracted from ${document.filename}.`,
        lessons: lessons.length ? lessons : [{ title: `${chapterTitle}: key concepts`, description: `Review the readable concepts in ${document.filename}.`, estimated_duration: 180 }],
      }
    }),
  }
}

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

    const { data: documents } = await supabase.from('documents').select('*').eq('course_id', courseId)
    if (!documents?.length) return NextResponse.json({ error: 'No documents' }, { status: 400 })

    const admin = createAdminClient()
    await admin.from('courses').update({ status: 'processing' }).eq('id', courseId)
    await admin.from('documents').update({ processing_status: 'processing' }).eq('course_id', courseId)

    // Run extraction + OCR + outline generation asynchronously so large/scanned PDFs
    // never stall the upload button HTTP request.
    processCourseDocumentsInBackground(courseId, documents).catch(console.error)

    return NextResponse.json({ success: true, status: 'processing' })
  } catch (error) {
    console.error('[Process API]', error)
    return NextResponse.json({ error: 'Failed to start processing' }, { status: 500 })
  }
}

async function processCourseDocumentsInBackground(courseId: string, documents: any[]) {
  const admin = createAdminClient()
  const tempDir = path.join(os.tmpdir(), `learnify-extract-${courseId}-${Date.now()}`)

  try {
    await fs.mkdir(tempDir, { recursive: true })

    const docSummaries: DocumentSummary[] = []
    const extractionFailures: string[] = []
    const scriptPath = path.join(process.cwd(), 'scripts', 'extract_document.py')

    try {
      for (const doc of documents) {
        try {
          let extracted: ExtractionOutput | null = doc.extracted_content as ExtractionOutput | null

          if (!hasUsableExtractedText(extracted)) {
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
              env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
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

          if (!hasUsableExtractedText(extracted)) {
            throw new Error(`${doc.filename} did not yield readable text. Check that OCR dependencies are installed, then retry.`)
          }

          const combinedText = (extracted.pages || [])
            .map(p => `[Page/Slide ${p.page}]\n${p.text}`)
            .join('\n\n')

          docSummaries.push({
            filename: doc.filename,
            content: combinedText || `Document ${doc.filename}`,
            pageCount: extracted.page_count || 1,
            headings: extracted.headings ?? [],
            topics: extracted.topics ?? [],
          })
        } catch (docErr) {
          console.error(`[Process API] Document ${doc.filename} failed:`, docErr)
          extractionFailures.push(docErr instanceof Error ? docErr.message : `${doc.filename} could not be read.`)
          await admin.from('documents').update({ processing_status: 'failed' }).eq('id', doc.id)
        }
      }
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {})
    }

    if (!docSummaries.length) {
      console.error(`[Process API] No readable content extracted for ${courseId}:`, extractionFailures)
      await admin.from('courses').update({ status: 'failed' }).eq('id', courseId)
      return
    }

    const ai = createAIProvider()
    let outlineResult = await ai.generateCourseOutline(docSummaries)
    if (!outlineResult.chapters?.some(chapter => chapter.title?.trim() && chapter.lessons?.length)) {
      console.warn('[Process API] AI returned an empty outline; using extracted headings as a recovery outline.')
      outlineResult = fallbackCourseOutline(docSummaries)
    }
    if (!outlineResult.chapters.length) {
      throw new Error('No chapters could be built from the extracted material.')
    }

    // Clear any prior partial chapters if re-processing
    await admin.from('chapters').delete().eq('course_id', courseId)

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
  } catch (error) {
    console.error(`[Process API] Background processing failed for ${courseId}:`, error)
    await admin.from('courses').update({ status: 'failed' }).eq('id', courseId)
  }
}
