/**
 * Video Generation Provider
 * Uses Remotion (@remotion/bundler + @remotion/renderer) + FFmpeg when USE_MOCK_VIDEO=false.
 * Falls back to MockVideoProvider when USE_MOCK_VIDEO=true.
 */

import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import type { LessonScript } from '@/types'
import { generateSceneTTS } from '@/lib/tts/provider'

const execFileAsync = promisify(execFile)

export interface RenderedLessonResult {
  localMp4Path: string
  durationSeconds: number
  isMock: boolean
}

let cachedBundleLocation: string | null = null

async function getRemotionBundle(): Promise<string> {
  if (cachedBundleLocation) return cachedBundleLocation
  const { bundle } = await import('@remotion/bundler')
  const entryPoint = path.join(process.cwd(), 'src', 'remotion', 'index.ts')
  cachedBundleLocation = await bundle({ entryPoint })
  return cachedBundleLocation
}

export async function renderLessonVideo(params: {
  lessonId: string
  courseTitle: string
  script: LessonScript
}): Promise<RenderedLessonResult> {
  if (process.env.USE_MOCK_VIDEO === 'true') {
    return {
      localMp4Path: '',
      durationSeconds: 180,
      isMock: true,
    }
  }

  const workDir = path.join(os.tmpdir(), `learnify-render-${params.lessonId}-${Date.now()}`)
  const ttsDir = path.join(workDir, 'tts')
  await fs.mkdir(workDir, { recursive: true })

  // 1. Synthesize narration audio + subtitle timings via edge-tts
  const scenes = params.script.scenes || []
  const ttsResults = await generateSceneTTS(
    scenes.map(s => ({ id: s.id, text: s.narration })),
    ttsDir
  )
  const ttsMap = new Map(ttsResults.map(r => [r.id, r]))

  // 2. Embed MP3 audio as base64 data URIs so Remotion Chromium plays each scene cleanly
  const fps = 30
  const remotionScenes = await Promise.all(
    scenes.map(async s => {
      const tts = ttsMap.get(s.id)
      const durationSec = tts?.durationSeconds ?? Math.max(5, s.duration_seconds || 8)
      let audioSrc: string | undefined
      if (tts?.audioPath) {
        const audioBuf = await fs.readFile(tts.audioPath)
        audioSrc = `data:audio/mpeg;base64,${audioBuf.toString('base64')}`
      }
      return {
        id: s.id,
        type: s.type,
        narration: s.narration,
        on_screen_text: s.on_screen_text,
        animation_component: s.animation_component,
        animation_props: s.animation_props,
        visual_description: s.visual_description,
        animation_timing: s.animation_timing,
        camera_instructions: s.camera_instructions,
        checkpoint: s.checkpoint,
        sound_effect: s.sound_effect,
        initial_state: s.initial_state,
        intermediate_states: s.intermediate_states,
        final_state: s.final_state,
        duration_frames: Math.max(60, Math.ceil((durationSec + 0.6) * fps)),
        audio_src: audioSrc,
        subtitles: tts?.subtitles || [],
      }
    })
  )

  const totalDurationSeconds = Math.round(
    remotionScenes.reduce((acc, s) => acc + s.duration_frames / fps, 0)
  )

  // 3. Bundle & render with Remotion
  const serveUrl = await getRemotionBundle()
  const { selectComposition, renderMedia } = await import('@remotion/renderer')

  const inputProps = {
    title: params.script.title,
    courseTitle: params.courseTitle,
    scenes: remotionScenes,
  }

  const composition = await selectComposition({
    serveUrl,
    id: 'LessonVideo',
    inputProps,
  })

  const rawMp4Path = path.join(workDir, `${params.lessonId}-raw.mp4`)
  const finalMp4Path = path.join(workDir, `${params.lessonId}.mp4`)

  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    outputLocation: rawMp4Path,
    inputProps,
  })

  // 4. Optimize MP4 with FFmpeg faststart for smooth web streaming
  try {
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      rawMp4Path,
      '-c',
      'copy',
      '-movflags',
      '+faststart',
      finalMp4Path,
    ])
    await fs.unlink(rawMp4Path).catch(() => {})
  } catch {
    // If faststart copy fails for any reason, use rawMp4Path
    await fs.rename(rawMp4Path, finalMp4Path)
  }

  // Clean up TTS intermediate files
  await fs.rm(ttsDir, { recursive: true, force: true }).catch(() => {})

  return {
    localMp4Path: finalMp4Path,
    durationSeconds: totalDurationSeconds,
    isMock: false,
  }
}
