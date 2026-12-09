/**
 * TTS Provider using edge-tts (100% free neural voices + subtitle timings)
 * Falls back to silent/estimated timing if USE_MOCK_TTS=true.
 */

import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export interface TTSSceneInput {
  id: string
  text: string
}

export interface SubtitleCue {
  start: number
  end: number
  text: string
}

export interface TTSResultScene {
  id: string
  audioPath: string | null
  durationSeconds: number
  subtitles: SubtitleCue[]
}

export async function generateSceneTTS(
  scenes: TTSSceneInput[],
  outputDir: string
): Promise<TTSResultScene[]> {
  if (process.env.USE_MOCK_TTS === 'true') {
    return scenes.map(s => {
      const words = s.text.split(/\s+/).filter(Boolean).length
      const duration = Math.max(5, Math.round(words / 2.4))
      return {
        id: s.id,
        audioPath: null,
        durationSeconds: duration,
        subtitles: [{ start: 0, end: duration, text: s.text }],
      }
    })
  }

  await fs.mkdir(outputDir, { recursive: true })
  const inputJsonPath = path.join(outputDir, 'tts_input.json')
  await fs.writeFile(inputJsonPath, JSON.stringify({ scenes }), 'utf-8')

  const scriptPath = path.join(process.cwd(), 'scripts', 'generate_tts.py')
  const voice = process.env.EDGE_TTS_VOICE || 'en-US-AndrewNeural'

  const { stdout } = await execFileAsync('python', [scriptPath, inputJsonPath, outputDir, voice], {
    maxBuffer: 10 * 1024 * 1024,
    env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
  })

  const parsed = JSON.parse(stdout) as {
    scenes: {
      id: string
      audio_path: string
      duration_seconds: number
      subtitles: SubtitleCue[]
    }[]
  }

  return parsed.scenes.map(s => ({
    id: s.id,
    audioPath: s.audio_path,
    durationSeconds: s.duration_seconds,
    subtitles: s.subtitles,
  }))
}
