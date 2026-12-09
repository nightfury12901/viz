import React from 'react'
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'

export interface RemotionSceneInput {
  id: string
  type: 'intro' | 'concept' | 'animation' | 'example' | 'summary'
  narration: string
  on_screen_text: string
  animation_component?: string
  animation_props?: Record<string, unknown>
  duration_frames: number
  audio_src?: string
  subtitles?: { start: number; end: number; text: string }[]
}

export interface LessonVideoProps {
  title: string
  courseTitle: string
  scenes: RemotionSceneInput[]
}

export const LessonVideo: React.FC<LessonVideoProps> = ({
  title,
  courseTitle,
  scenes,
}) => {
  const { fps } = useVideoConfig()

  let currentStart = 0

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#f8fafd',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}>
      {scenes.map((scene, idx) => {
        const from = currentStart
        const durationInFrames = Math.max(30, scene.duration_frames)
        currentStart += durationInFrames

        return (
          <Sequence key={scene.id || idx} from={from} durationInFrames={durationInFrames}>
            <SceneRenderer
              scene={scene}
              lessonTitle={title}
              courseTitle={courseTitle}
              sceneIndex={idx}
              totalScenes={scenes.length}
              fps={fps}
            />
            {scene.audio_src ? <Audio src={scene.audio_src} /> : null}
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}

const SceneRenderer: React.FC<{
  scene: RemotionSceneInput
  lessonTitle: string
  courseTitle: string
  sceneIndex: number
  totalScenes: number
  fps: number
}> = ({ scene, lessonTitle, courseTitle, sceneIndex, totalScenes, fps }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()

  const fadeIn = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: 'clamp' })
  const fadeOut = interpolate(
    frame,
    [Math.max(15, durationInFrames - 12), durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  )
  const opacity = Math.min(fadeIn, fadeOut)
  const slideUp = interpolate(frame, [0, 18], [24, 0], { extrapolateRight: 'clamp' })

  const currentSec = frame / fps
  const activeSubtitle =
    scene.subtitles?.find(s => currentSec >= s.start && currentSec <= s.end)?.text ||
    scene.narration

  const progressRatio = (sceneIndex + frame / Math.max(1, durationInFrames)) / Math.max(1, totalScenes)

  return (
    <AbsoluteFill
      style={{
        padding: 48,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        opacity,
      }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: '#1a73e8',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 18,
            }}>
            L
          </div>
          <div>
            <div style={{ fontSize: 14, color: '#5f6368', fontWeight: 500 }}>{courseTitle}</div>
            <div style={{ fontSize: 20, color: '#1f1f1f', fontWeight: 600 }}>{lessonTitle}</div>
          </div>
        </div>
        <div
          style={{
            backgroundColor: '#e8f0fe',
            color: '#1a73e8',
            padding: '8px 18px',
            borderRadius: 999,
            fontSize: 14,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: 0.8,
          }}>
          {scene.type}
        </div>
      </div>

      {/* Main Visual Stage */}
      <div
        style={{
          flex: 1,
          marginTop: 28,
          marginBottom: 24,
          backgroundColor: '#ffffff',
          borderRadius: 28,
          border: '2px solid #e1e5ea',
          padding: 40,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          transform: `translateY(${slideUp}px)`,
        }}>
        <VisualStage scene={scene} frame={frame} fps={fps} durationInFrames={durationInFrames} />
      </div>

      {/* Bottom Captions + Progress */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            alignSelf: 'center',
            maxWidth: '88%',
            backgroundColor: 'rgba(31, 31, 31, 0.88)',
            color: '#ffffff',
            padding: '12px 24px',
            borderRadius: 14,
            fontSize: 20,
            lineHeight: 1.4,
            textAlign: 'center',
          }}>
          {activeSubtitle}
        </div>
        <div style={{ height: 6, width: '100%', backgroundColor: '#e1e5ea', borderRadius: 999, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${Math.min(100, progressRatio * 100)}%`, backgroundColor: '#1a73e8' }} />
        </div>
      </div>
    </AbsoluteFill>
  )
}

const VisualStage: React.FC<{
  scene: RemotionSceneInput
  frame: number
  fps: number
  durationInFrames: number
}> = ({ scene, frame, fps, durationInFrames }) => {
  const comp = scene.animation_component || ''
  const props = scene.animation_props || {}

  if (comp.includes('Flowchart') && Array.isArray(props.nodes)) {
    const nodes = props.nodes as { id: string; label: string; x: number; y: number }[]
    const edges = (props.edges as { from: string; to: string; label?: string }[]) || []
    const nodeMap = new Map(nodes.map(n => [n.id, n]))

    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: 26, fontWeight: 600, color: '#1f1f1f', marginBottom: 16 }}>
          {(props.title as string) || scene.on_screen_text}
        </div>
        <svg viewBox="0 0 600 280" style={{ width: '88%', maxHeight: 340 }}>
          <defs>
            <marker id="remotion-arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#1a73e8" />
            </marker>
          </defs>
          {edges.map((edge, i) => {
            const from = nodeMap.get(edge.from)
            const to = nodeMap.get(edge.to)
            if (!from || !to) return null
            const edgeProgress = interpolate(frame, [20 + i * 20, 40 + i * 20], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
            const x1 = from.x + 60
            const y1 = from.y + 24
            const x2 = from.x + 60 + (to.x - from.x) * edgeProgress
            const y2 = from.y + 24 + (to.y - from.y) * edgeProgress
            return (
              <g key={i} opacity={edgeProgress}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1a73e8" strokeWidth="3" markerEnd="url(#remotion-arrow)" />
                {edge.label ? (
                  <text x={(from.x + to.x) / 2 + 60} y={(from.y + to.y) / 2 + 12} fontSize="13" fill="#5f6368" textAnchor="middle">
                    {edge.label}
                  </text>
                ) : null}
              </g>
            )
          })}
          {nodes.map((node, i) => {
            const scale = spring({ frame: Math.max(0, frame - i * 12), fps, config: { damping: 14 } })
            return (
              <g key={node.id} transform={`translate(${node.x}, ${node.y}) scale(${scale})`}>
                <rect width="120" height="48" rx="12" fill="#e8f0fe" stroke="#1a73e8" strokeWidth="2" />
                <text x="60" y="29" textAnchor="middle" fill="#174ea6" fontSize="14" fontWeight="600">
                  {node.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    )
  }

  if (comp.includes('NetworkHandshake') && Array.isArray(props.steps)) {
    const steps = props.steps as { from: string; to: string; label: string }[]
    const entities = Array.from(new Set(steps.flatMap(s => [s.from, s.to])))
    return (
      <div style={{ width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: 26, fontWeight: 600, color: '#1f1f1f', marginBottom: 16 }}>
          {scene.on_screen_text}
        </div>
        <svg viewBox="0 0 560 240" style={{ width: '85%', margin: '0 auto' }}>
          {entities.map((ent, i) => (
            <g key={ent}>
              <rect x={i * 220 + 130} y={16} width={100} height={36} rx={10} fill="#e8f0fe" stroke="#1a73e8" strokeWidth={2} />
              <text x={i * 220 + 180} y={39} textAnchor="middle" fontSize={14} fontWeight={600} fill="#174ea6">
                {ent}
              </text>
              <line x1={i * 220 + 180} y1={52} x2={i * 220 + 180} y2={220} stroke="#d2e3fc" strokeWidth={2} strokeDasharray="5 4" />
            </g>
          ))}
          {steps.map((step, i) => {
            const p = interpolate(frame, [15 + i * 30, 40 + i * 30], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
            const x1 = entities.indexOf(step.from) * 220 + 180
            const x2 = entities.indexOf(step.to) * 220 + 180
            const curX = x1 + (x2 - x1) * p
            const y = 85 + i * 44
            return (
              <g key={i} opacity={p > 0.05 ? 1 : 0}>
                <line x1={x1} y1={y} x2={curX} y2={y} stroke="#1a73e8" strokeWidth={3} />
                <circle cx={curX} cy={y} r={6} fill="#1a73e8" />
                <text x={(x1 + x2) / 2} y={y - 10} textAnchor="middle" fontSize={13} fontWeight={600} fill="#1f1f1f">
                  {step.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    )
  }

  if (comp.includes('Timeline') && Array.isArray(props.events)) {
    const events = props.events as { year: string; title: string; description: string }[]
    return (
      <div style={{ width: '85%', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ fontSize: 26, fontWeight: 600, color: '#1f1f1f', textAlign: 'center', marginBottom: 8 }}>
          {scene.on_screen_text}
        </div>
        {events.slice(0, 4).map((ev, i) => {
          const op = interpolate(frame, [i * 18, i * 18 + 15], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20, opacity: op }}>
              <div style={{ minWidth: 96, padding: '6px 12px', borderRadius: 999, backgroundColor: '#e8f0fe', color: '#1a73e8', fontWeight: 600, fontSize: 14, textAlign: 'center' }}>
                {ev.year}
              </div>
              <div style={{ flex: 1, backgroundColor: '#f8fafd', border: '1px solid #e1e5ea', borderRadius: 14, padding: '12px 18px' }}>
                <div style={{ fontSize: 16, fontWeight: 600, color: '#1f1f1f' }}>{ev.title}</div>
                <div style={{ fontSize: 13, color: '#5f6368', marginTop: 2 }}>{ev.description}</div>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  if (comp.includes('Sorting') && Array.isArray(props.initialArray)) {
    const arr = props.initialArray as number[]
    const max = Math.max(...arr, 1)
    const sortedProgress = interpolate(frame, [20, Math.max(40, durationInFrames - 20)], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    const displayArr = sortedProgress > 0.7 ? [...arr].sort((a, b) => a - b) : arr

    return (
      <div style={{ width: '80%', textAlign: 'center' }}>
        <div style={{ fontSize: 26, fontWeight: 600, color: '#1f1f1f', marginBottom: 24 }}>{scene.on_screen_text}</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 18, height: 220 }}>
          {displayArr.map((val, i) => (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: '#1f1f1f', marginBottom: 6 }}>{val}</div>
              <div
                style={{
                  width: '100%',
                  maxWidth: 64,
                  height: `${(val / max) * 80}%`,
                  borderRadius: '12px 12px 4px 4px',
                  backgroundColor: sortedProgress > 0.7 ? '#1e8e3e' : '#1a73e8',
                }}
              />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (Array.isArray(props.steps) && props.steps.length > 0) {
    const steps = props.steps as { label: string; description?: string; icon?: string }[]
    return (
      <div style={{ width: '92%', textAlign: 'center' }}>
        <div style={{ fontSize: 28, fontWeight: 600, color: '#1f1f1f', marginBottom: 28 }}>
          {(props.title as string) || scene.on_screen_text}
        </div>
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center' }}>
          {steps.slice(0, 4).map((st, i) => {
            const scale = spring({ frame: Math.max(0, frame - i * 16), fps, config: { damping: 14 } })
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  backgroundColor: '#f8fafd',
                  border: '2px solid #d2e3fc',
                  borderRadius: 20,
                  padding: 24,
                  transform: `scale(${scale})`,
                }}>
                <div style={{ fontSize: 34, marginBottom: 10 }}>{st.icon || '💡'}</div>
                <div style={{ fontSize: 18, fontWeight: 600, color: '#1f1f1f' }}>{st.label}</div>
                {st.description ? (
                  <div style={{ fontSize: 14, color: '#5f6368', marginTop: 8, lineHeight: 1.4 }}>{st.description}</div>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Clean visual card for Intro / Example / Summary scenes
  const cardScale = spring({ frame, fps, config: { damping: 16 } })
  const bgMap: Record<string, string> = {
    intro: '#e8f0fe',
    concept: '#f0f4f9',
    animation: '#f3e8fd',
    example: '#fef7e0',
    summary: '#e6f4ea',
  }

  return (
    <div
      style={{
        maxWidth: '82%',
        textAlign: 'center',
        backgroundColor: bgMap[scene.type] || '#f0f4f9',
        borderRadius: 24,
        padding: '44px 56px',
        transform: `scale(${cardScale})`,
      }}>
      <div style={{ fontSize: 36, fontWeight: 600, color: '#1f1f1f', lineHeight: 1.3, whiteSpace: 'pre-wrap' }}>
        {scene.on_screen_text}
      </div>
    </div>
  )
}
