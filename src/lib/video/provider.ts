/**
 * Mock Video Generation Provider
 * Used when USE_MOCK_VIDEO=true or Remotion/FFmpeg is not configured.
 * Returns placeholder video metadata without real rendering.
 */

export interface VideoProvider {
  generateVideo(lessonId: string, script: LessonVideoRequest): Promise<VideoResult>
  getStatus(jobId: string): Promise<VideoJobStatus>
}

export interface LessonVideoRequest {
  title: string
  scenes: VideoScene[]
  narration_urls: string[]
  subtitle_data: SubtitleCue[]
}

export interface VideoScene {
  id: string
  animation_component: string
  animation_props: Record<string, unknown>
  narration_text: string
  duration_frames: number
  on_screen_text: string
}

export interface SubtitleCue {
  start: number
  end: number
  text: string
}

export interface VideoResult {
  job_id: string
  status: 'queued' | 'rendering' | 'completed' | 'failed'
  video_url?: string
  thumbnail_url?: string
  duration?: number
}

export interface VideoJobStatus {
  job_id: string
  status: 'queued' | 'rendering' | 'completed' | 'failed'
  progress: number
  video_url?: string
  error?: string
}

class MockVideoProvider implements VideoProvider {
  private jobs = new Map<string, VideoJobStatus>()

  async generateVideo(lessonId: string, script: LessonVideoRequest): Promise<VideoResult> {
    const jobId = `mock-job-${lessonId}-${Date.now()}`

    this.jobs.set(jobId, {
      job_id: jobId,
      status: 'queued',
      progress: 0
    })

    // Simulate async rendering progression
    setTimeout(() => {
      const job = this.jobs.get(jobId)
      if (job) {
        this.jobs.set(jobId, { ...job, status: 'rendering', progress: 30 })
      }
    }, 2000)

    setTimeout(() => {
      const job = this.jobs.get(jobId)
      if (job) {
        this.jobs.set(jobId, { ...job, progress: 70 })
      }
    }, 5000)

    setTimeout(() => {
      const job = this.jobs.get(jobId)
      if (job) {
        this.jobs.set(jobId, {
          ...job,
          status: 'completed',
          progress: 100,
          // Use a demo video URL - in production this would be a Supabase Storage URL
          video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        })
      }
    }, 8000)

    return {
      job_id: jobId,
      status: 'queued',
    }
  }

  async getStatus(jobId: string): Promise<VideoJobStatus> {
    return this.jobs.get(jobId) || {
      job_id: jobId,
      status: 'failed',
      progress: 0,
      error: 'Job not found'
    }
  }
}

export function createVideoProvider(): VideoProvider {
  const useMock = process.env.USE_MOCK_VIDEO === 'true'

  if (useMock) {
    console.log('[Video] Using MOCK video provider (demo mode)')
    return new MockVideoProvider()
  }

  // Real Remotion/FFmpeg provider would go here
  console.log('[Video] Using MOCK video provider (Remotion not configured)')
  return new MockVideoProvider()
}
