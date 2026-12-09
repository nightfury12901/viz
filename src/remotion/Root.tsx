import React from 'react'
import { Composition } from 'remotion'
import { LessonVideo, type LessonVideoProps } from './LessonVideo'

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="LessonVideo"
        component={LessonVideo as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={900}
        fps={30}
        width={1280}
        height={720}
        defaultProps={{
          title: 'Visual Lesson',
          courseTitle: 'Course',
          scenes: [
            {
              id: 'scene-1',
              type: 'intro',
              narration: 'Welcome to this visual lesson.',
              on_screen_text: 'Visual Lesson',
              duration_frames: 150,
            },
          ],
        } satisfies LessonVideoProps}
        calculateMetadata={({ props }) => {
          const p = props as unknown as LessonVideoProps
          const totalFrames = Math.max(
            90,
            (p.scenes || []).reduce((acc, s) => acc + Math.max(30, s.duration_frames || 150), 0)
          )
          return {
            durationInFrames: totalFrames,
            fps: 30,
            width: 1280,
            height: 720,
          }
        }}
      />
    </>
  )
}
