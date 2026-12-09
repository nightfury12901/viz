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
  visual_description?: string
  animation_timing?: string
  checkpoint?: { prompt: string; reveal: string }
  camera_instructions?: string
  sound_effect?: string
  initial_state?: Record<string, unknown>
  intermediate_states?: Record<string, unknown>[]
  final_state?: Record<string, unknown>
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
  const truthTableScene = scene.animation_component === 'TruthTable' || /truth\s*table/i.test(`${scene.on_screen_text} ${scene.narration}`)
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
          backgroundColor: scene.animation_component === 'AndGate' || scene.animation_component === 'OrGate' || truthTableScene ? '#0b1020' : '#ffffff',
          borderRadius: 28,
          border: scene.animation_component === 'AndGate' || scene.animation_component === 'OrGate' || truthTableScene ? '2px solid #263354' : '2px solid #e1e5ea',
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
  const titleAndNarration = `${scene.on_screen_text} ${scene.narration} ${String(props.title ?? '')}`

  if ((comp === 'AndGate' || comp === 'OrGate') && Array.isArray(props.scenarios)) {
    const isAnd = comp === 'AndGate'
    const scenarios = props.scenarios as { p: boolean; q: boolean; label: string; output: boolean }[]
    const phase = String(props.phase || 'demonstration')
    const demonstration = phase === 'demonstration' || phase === 'truth-table' || phase === 'recap'
    const index = phase === 'checkpoint' ? 1 : phase === 'hook' || phase === 'inputs' ? 0 : demonstration
      ? Math.min(scenarios.length - 1, Math.floor((frame / Math.max(1, durationInFrames)) * scenarios.length)) : 0
    const active = scenarios[index] ?? scenarios[0]
    const reveal = phase !== 'checkpoint' || frame > Math.min(70, durationInFrames * 0.38)
    const pColor = active?.p ? '#34d399' : '#fb7185'
    const qColor = active?.q ? '#34d399' : '#fb7185'
    const outColor = reveal && active?.output ? '#34d399' : '#fb7185'
    const gatePulse = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 16 } })
    return (
      <div style={{ width: '94%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10, color: '#e5e7eb', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ textAlign: 'center', fontSize: 18, color: '#a5b4fc', letterSpacing: 2, textTransform: 'uppercase' }}>{String(props.analogy || (isAnd ? 'Logical conjunction' : 'Logical disjunction'))}</div>
        <svg viewBox="0 0 900 330" style={{ width: '100%', maxHeight: 300 }}>
          <defs>
            <filter id="and-glow"><feGaussianBlur stdDeviation="7" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
          </defs>
          <path d="M80 105 H330 M80 225 H330 M530 165 H795" stroke="#475569" strokeWidth="7" strokeLinecap="round" />
          <path d="M330 85 H415 A80 80 0 0 1 415 245 H330 Z" fill="#172554" stroke="#818cf8" strokeWidth="5" transform={`translate(0 ${Math.round((1-gatePulse)*8)})`} />
          <text x="405" y="178" textAnchor="middle" fill="#c7d2fe" fontSize="36" fontWeight="700">{isAnd ? 'AND' : 'OR'}</text>
          <circle cx="80" cy="105" r="25" fill={pColor} filter="url(#and-glow)" />
          <circle cx="80" cy="225" r="25" fill={qColor} filter="url(#and-glow)" />
          <circle cx="795" cy="165" r="30" fill={outColor} filter="url(#and-glow)" />
          <text x="80" y="57" textAnchor="middle" fill="#f8fafc" fontSize="22" fontWeight="700">P · {active?.p ? 'TRUE' : 'FALSE'}</text>
          <text x="80" y="286" textAnchor="middle" fill="#f8fafc" fontSize="22" fontWeight="700">Q · {active?.q ? 'TRUE' : 'FALSE'}</text>
          <text x="795" y="115" textAnchor="middle" fill="#f8fafc" fontSize="20" fontWeight="700">OUTPUT</text>
          <text x="795" y="220" textAnchor="middle" fill="#f8fafc" fontSize="21" fontWeight="700">{reveal ? active?.output ? 'TRUE' : 'FALSE' : '?'}</text>
          <text x="405" y="300" textAnchor="middle" fill="#94a3b8" fontSize="20">{active?.label}</text>
        </svg>
        {(phase === 'truth-table' || phase === 'recap') && (
          <div style={{ alignSelf: 'center', minWidth: 450, padding: '7px 16px', borderRadius: 12, backgroundColor: '#111827', border: '1px solid #334155' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, textAlign: 'center', color: '#94a3b8', fontSize: 16, paddingBottom: 4, borderBottom: '1px solid #334155' }}><b>P</b><b>Q</b><b>{isAnd ? 'P ∧ Q' : 'P ∨ Q'}</b></div>
            {scenarios.map((row, i) => <div key={i} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, textAlign: 'center', color: i === index ? '#a5b4fc' : '#e2e8f0', fontSize: 17, fontWeight: i === index ? 700 : 400, paddingTop: 4 }}><span>{row.p ? 'T' : 'F'}</span><span>{row.q ? 'T' : 'F'}</span><span>{row.output ? 'T' : 'F'}</span></div>)}
          </div>
        )}
        {phase === 'checkpoint' && <div style={{ textAlign: 'center', color: reveal ? '#86efac' : '#fde68a', fontSize: 21, fontWeight: 700 }}>{reveal ? scene.checkpoint?.reveal || 'False: both inputs must be true.' : scene.checkpoint?.prompt || 'Predict the output…'}</div>}
      </div>
    )
  }

  if (comp === 'TruthTable' || (/truth\s*table/i.test(titleAndNarration) && Array.isArray(props.steps))) {
    return <TruthTableVisual props={props} title={scene.on_screen_text} frame={frame} duration={durationInFrames} context={titleAndNarration} />
  }

  if (['Mechanism', 'Circulation', 'Photosynthesis', 'BinarySearch', 'Dijkstra', 'GraphPlot', 'HistoricalStory', 'MolecularBond', 'SupplyDemand', 'FieldLines', 'CaseStudy', 'PlateTectonics'].includes(comp)) {
    return <SubjectVisual type={comp} props={props} frame={frame} fps={fps} duration={durationInFrames} title={scene.on_screen_text} />
  }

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

const TruthTableVisual: React.FC<{ props: Record<string, unknown>; title: string; frame: number; duration: number; context: string }> = ({ props, title, frame, duration, context }) => {
  const operation = String(props.operator ?? (/disjunction|\bOR\b|∨/i.test(context) ? 'or' : 'and')).toLowerCase()
  const symbol = operation === 'or' ? '∨' : '∧'
  const rawRows = Array.isArray(props.rows) ? props.rows as { p?: unknown; q?: unknown; output?: unknown }[] : []
  const rawSteps = Array.isArray(props.steps) ? props.steps as { label?: string; description?: string }[] : []
  const legacyRows = rawSteps.flatMap(step => {
    const inputMatch = `${step.label ?? ''} ${step.description ?? ''}`.match(/p\s*=\s*(true|false|t|f|1|0).*?q\s*=\s*(true|false|t|f|1|0)/i)
    if (!inputMatch) return []
    const truthy = (value: string) => /^(true|t|1)$/i.test(value)
    return [{ p: truthy(inputMatch[1]), q: truthy(inputMatch[2]) }]
  })
  const inputPairs = rawRows.length ? rawRows : legacyRows
  const rows = [[true, true], [true, false], [false, true], [false, false]].map(([p, q]) => {
    const source = inputPairs.find(row => row.p === p && row.q === q)
    const output = operation === 'or' ? p || q : p && q
    return { p, q, output: source && typeof (source as { output?: unknown }).output === 'boolean' ? (source as { output: boolean }).output : output }
  })
  const activeRow = Math.min(rows.length - 1, Math.floor((frame / Math.max(1, duration)) * rows.length))
  const tableStyle: React.CSSProperties = { width: 'min(86%, 760px)', alignSelf: 'center', color: '#f8fafc', fontFamily: 'Inter, sans-serif' }
  const cellStyle: React.CSSProperties = { minHeight: 58, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #3b4962', fontSize: 24, fontWeight: 600 }
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 20, color: '#f8fafc', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ textAlign: 'center', color: '#c7d2fe', fontSize: 34, fontWeight: 700 }}>{title || `Truth table for P ${symbol} Q`}</div>
      <div style={{ ...tableStyle, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', overflow: 'hidden', borderRadius: 18, border: '2px solid #64748b', background: '#111827' }}>
        {["P", "Q", `P ${symbol} Q`].map(label => <div key={label} style={{ ...cellStyle, minHeight: 66, color: '#c7d2fe', background: '#1e293b', fontSize: 26 }}>{label}</div>)}
        {rows.flatMap((row, index) => [
          <div key={`${index}-p`} style={{ ...cellStyle, background: index === activeRow ? '#243552' : '#111827', borderColor: index === activeRow ? '#818cf8' : '#3b4962', color: row.p ? '#86efac' : '#fda4af' }}>{row.p ? 'T' : 'F'}</div>,
          <div key={`${index}-q`} style={{ ...cellStyle, background: index === activeRow ? '#243552' : '#111827', borderColor: index === activeRow ? '#818cf8' : '#3b4962', color: row.q ? '#86efac' : '#fda4af' }}>{row.q ? 'T' : 'F'}</div>,
          <div key={`${index}-result`} style={{ ...cellStyle, background: index === activeRow ? '#243552' : '#111827', borderColor: index === activeRow ? '#818cf8' : '#3b4962', color: index <= activeRow ? row.output ? '#86efac' : '#fda4af' : '#64748b' }}>{index <= activeRow ? row.output ? 'T' : 'F' : '·'}</div>,
        ])}
      </div>
      <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 19 }}>T = true · F = false · {operation === 'or' ? 'true when at least one input is true' : 'true only when both inputs are true'}</div>
    </div>
  )
}

const SubjectVisual: React.FC<{ type: string; props: Record<string, unknown>; frame: number; fps: number; duration: number; title: string }> = ({ type, props, frame, fps, duration, title }) => {
  const progress = interpolate(frame, [0, Math.max(1, duration - 1)], [0, 1], { extrapolateRight: 'clamp' })
  const step = Math.min(3, Math.floor(progress * 4))
  const ink = '#e5e7eb'
  const cyan = '#38bdf8'
  const amber = '#fbbf24'
  const green = '#34d399'
  const base = (children: React.ReactNode) => <div style={{ width: '100%', height: '100%', color: ink, background: 'radial-gradient(ellipse at center, #18243b, #0b1020 75%)', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: 24, fontFamily: 'Inter, sans-serif' }}><div style={{ textAlign: 'center', color: '#a5b4fc', fontSize: 19, letterSpacing: 2, marginBottom: 12 }}>{title}</div>{children}</div>
  if (type === 'Mechanism') {
    const stages = (props.stages as { label: string; description?: string }[]) ?? []
    const piston = 95 + Math.sin(progress * Math.PI * 8) * 38
    return base(<><svg viewBox="0 0 700 300" style={{ width: '90%', alignSelf: 'center' }}><rect x="248" y="35" width="205" height="215" rx="20" fill="#1e293b" stroke="#94a3b8" strokeWidth="6"/><rect x="275" y={piston} width="150" height="35" rx="8" fill={step === 2 ? amber : cyan}/><path d="M350 185 L420 265 L500 235" fill="none" stroke="#f8fafc" strokeWidth="12" strokeLinecap="round"/><circle cx="500" cy="235" r="24" fill="#64748b" stroke="#cbd5e1" strokeWidth="6"/><path d="M285 58 Q350 15 416 58" fill="none" stroke={step === 1 ? amber : '#64748b'} strokeWidth="12"/></svg><div style={{ textAlign: 'center', fontSize: 23, color: amber }}>{stages[step]?.label || ['Intake', 'Compression', 'Power', 'Exhaust'][step]}</div><div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 17 }}>{stages[step]?.description}</div></>)
  }
  if (type === 'Circulation') {
    const stages = (props.stages as { label: string; description?: string }[]) ?? []
    const offset = (progress * 1200) % 1200
    return base(<><svg viewBox="0 0 760 300" style={{ width: '92%', alignSelf: 'center' }}><path d="M375 150 C375 85 270 75 240 35 C150 -20 100 105 185 155 C250 200 310 170 375 150 C440 130 510 95 570 45 C670 -5 700 130 610 155 C535 180 450 160 375 150" fill="none" stroke="#334155" strokeWidth="24"/><path d="M375 150 C375 85 270 75 240 35 C150 -20 100 105 185 155 C250 200 310 170 375 150 C440 130 510 95 570 45 C670 -5 700 130 610 155 C535 180 450 160 375 150" fill="none" stroke={progress < .5 ? '#60a5fa' : '#fb7185'} strokeWidth="10" strokeDasharray="45 30" strokeDashoffset={-offset}/><path d="M335 112 Q375 75 415 112 L400 184 Q375 215 350 184 Z" fill="#be123c" stroke="#fda4af" strokeWidth="4"/><text x="375" y="158" textAnchor="middle" fontSize="18" fill="white">HEART</text><text x="155" y="270" fill="#93c5fd" fontSize="19">LUNGS · oxygen pickup</text><text x="490" y="270" fill="#fda4af" fontSize="19">BODY · oxygen delivery</text></svg><div style={{ textAlign: 'center', fontSize: 22, color: amber }}>{stages[step]?.label || (progress < .5 ? 'Right heart → lungs' : 'Left heart → body')}</div><div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 17 }}>{stages[step]?.description}</div></>)
  }
  if (type === 'Photosynthesis') {
    const stages = (props.stages as { label: string; description?: string }[]) ?? []
    const pulse = 70 + Math.sin(progress * Math.PI * 8) * 10
    return base(<><svg viewBox="0 0 760 300" style={{ width: '94%', alignSelf: 'center' }}><path d="M370 240 C150 210 170 50 370 40 C570 50 590 210 370 240Z" fill="#14532d" stroke="#4ade80" strokeWidth="7"/><path d="M370 42 V240 M370 150 L250 90 M370 180 L500 100 M370 210 L270 170 M370 210 L500 175" stroke="#86efac" strokeWidth="5"/><circle cx={pulse} cy="100" r="20" fill="#facc15"/><text x={pulse} y="70" fill="#fef08a" fontSize="17">LIGHT</text><text x="60" y="155" fill="#93c5fd" fontSize="21">H₂O</text><text x="595" y="155" fill="#c4b5fd" fontSize="21">CO₂</text><path d="M100 165 H230 M650 165 H520" stroke="#38bdf8" strokeWidth="5" strokeDasharray="12 9"/><text x="570" y="272" fill="#86efac" fontSize="21">GLUCOSE + O₂ →</text><path d="M520 235 H700" stroke="#34d399" strokeWidth="5"/></svg><div style={{ textAlign: 'center', color: amber, fontSize: 22 }}>{stages[step]?.label || ['Capture light', 'Split water', 'Fix carbon', 'Build glucose'][step]}</div><div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 17 }}>{stages[step]?.description || 'Light energy drives the conversion of water and carbon dioxide into stored chemical energy.'}</div></>)
  }
  if (type === 'BinarySearch') {
    const values = (props.values as number[]) ?? [2, 5, 8, 12, 16]
    const target = Number(props.target ?? 12)
    const arr = [...values].slice(0, 12).sort((a, b) => a-b)
    let low = 0, high = arr.length - 1
    const turns = Math.max(1, Math.ceil(Math.log2(arr.length + 1)))
    const iteration = Math.min(turns, Math.floor(progress * turns))
    let mid = -1
    for (let i=0; i<=iteration && low<=high; i++) { mid = Math.floor((low+high)/2); if (arr[mid] === target) break; if (arr[mid] < target) low=mid+1; else high=mid-1 }
    const found = arr[mid] === target
    return base(<><div style={{ textAlign: 'center', fontSize: 19, color: '#94a3b8' }}>Sorted values · target = <b style={{color:amber}}>{target}</b></div><div style={{ display:'flex', gap:9, justifyContent:'center', margin:'50px 0 28px' }}>{arr.map((value,i)=>{const active=i>=low&&i<=high; return <div key={i} style={{ width:68, height:70, borderRadius:14, display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, fontWeight:700, background: i===mid?(found? '#166534':'#92400e'):active?'#1e3a5f':'#1e293b', color:active?'#f8fafc':'#64748b', border:`2px solid ${i===mid?amber:'#475569'}`, transform:i===mid?'scale(1.12)':'scale(1)' }}>{value}</div>})}</div><div style={{ textAlign:'center', fontSize:23, color:found?green:cyan }}>Compare the middle value · {found?'Target found':`Keep only indices ${low}–${high}`}</div><div style={{ textAlign:'center', marginTop:12, color:'#94a3b8' }}>Each comparison discards half of the remaining search range.</div></>)
  }
  if (type === 'Dijkstra') {
    const edges = (props.graph as {from:string;to:string;weight:number}[]) ?? []
    const ids = Array.from(new Set(edges.flatMap(e=>[e.from,e.to]))).slice(0,7)
    const coords = ids.map((id,i)=>({id,x:100+(i%4)*165,y:i<4?90:220}))
    const source=String(props.source||ids[0]||'A'), destination=String(props.destination||ids.at(-1)||'D')
    const shown=Math.ceil(progress*edges.length)
    const distance:Record<string,number> = Object.fromEntries(ids.map(id=>[id, id===source?0:Number.POSITIVE_INFINITY]))
    const visited = new Set<string>()
    const states: {distance:Record<string,number>;current:string|null;visited:string[]}[] = [{distance:{...distance},current:null,visited:[]}]
    for(let n=0;n<ids.length;n++){let current:string|null=null; for(const id of ids) if(!visited.has(id)&&(current===null||distance[id]<distance[current])) current=id; if(current===null||!Number.isFinite(distance[current])) break; visited.add(current); for(const edge of edges) if(edge.from===current&&distance[edge.to]>distance[current]+edge.weight) distance[edge.to]=distance[current]+edge.weight; states.push({distance:{...distance},current,visited:[...visited]}) }
    const state=states[Math.min(states.length-1,Math.floor(progress*(states.length-1)))]
    return base(<><svg viewBox="0 0 760 320" style={{ width:'94%', alignSelf:'center' }}>{edges.slice(0,14).map((edge,i)=>{const a=coords.find(n=>n.id===edge.from),b=coords.find(n=>n.id===edge.to);if(!a||!b)return null;const known=i<shown;return <g key={i} opacity={known?1:.22}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={i===shown-1?amber:'#64748b'} strokeWidth={i===shown-1?6:3}/><text x={(a.x+b.x)/2} y={(a.y+b.y)/2-9} textAnchor="middle" fill={ink} fontSize="17">{edge.weight}</text></g>})}{coords.map(node=><g key={node.id}><circle cx={node.x} cy={node.y} r="31" fill={node.id===destination&&state.visited.includes(destination)?'#166534':node.id===source?'#1d4ed8':'#172033'} stroke={node.id===state.current?amber:node.id===source?cyan:node.id===destination?green:'#94a3b8'} strokeWidth="4"/><text x={node.x} y={node.y+7} textAnchor="middle" fill="white" fontSize="20">{node.id}</text><text x={node.x} y={node.y+55} textAnchor="middle" fill={amber} fontSize="16">{Number.isFinite(state.distance[node.id])?state.distance[node.id]:'∞'}</text></g>)}</svg><div style={{ textAlign:'center', color:amber, fontSize:21 }}>Choose the smallest tentative distance, then relax its outgoing edges.</div><div style={{ textAlign:'center', color:'#94a3b8', fontSize:17 }}>Source {source} · destination {destination} · tentative distances update after each node</div></>)
  }
  if (type === 'GraphPlot') {
    const equation = String(props.equation || 'y = x²')
    const point = Math.round(progress * 160) / 20 - 4
    const y = Math.max(-3.5, Math.min(3.5, point * point - 2))
    const px = 350 + point * 55, py = 160 - y * 30
    return base(<><svg viewBox="0 0 700 320" style={{ width: '90%', alignSelf: 'center' }}><path d="M80 160 H620 M350 25 V290" stroke="#64748b" strokeWidth="2"/><path d="M130 40 Q350 300 570 40" fill="none" stroke={cyan} strokeWidth="7"/><path d={`M${px} 160 V${py} H350`} fill="none" stroke={amber} strokeDasharray="8 6" strokeWidth="3"/><circle cx={px} cy={py} r="12" fill={amber}/><text x="365" y="45" fill={ink} fontSize="22">y</text><text x="610" y="185" fill={ink} fontSize="22">x</text><text x="500" y="65" fill={cyan} fontSize="22">{equation}</text><text x="360" y="300" fill={amber} fontSize="18">x = {point.toFixed(1)}  →  y = {y.toFixed(1)}</text></svg><div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 18 }}>Move along x; observe how the output y changes.</div></>)
  }
  if (type === 'HistoricalStory') {
    const events = (props.events as { year: string; title: string; description?: string }[]) ?? []
    return base(<svg viewBox="0 0 760 300" style={{ width: '94%', alignSelf: 'center' }}><path d="M80 150 H680" stroke="#64748b" strokeWidth="5"/>{events.slice(0, 5).map((event, i) => { const x = 100 + i * 140; const shown = progress >= i / Math.max(1, events.length); return <g key={i} opacity={shown ? 1 : .15}><circle cx={x} cy="150" r="12" fill={i === step ? amber : cyan}/><path d={`M${x} 138 V${i % 2 ? 90 : 205}`} stroke="#64748b" strokeWidth="2"/><text x={x} y={i % 2 ? 70 : 240} textAnchor="middle" fill={amber} fontSize="16">{event.year}</text><text x={x} y={i % 2 ? 48 : 265} textAnchor="middle" fill={ink} fontSize="14">{event.title.slice(0, 18)}</text></g>})}</svg>)
  }
  if (type === 'MolecularBond') {
    const atoms = (props.atoms as { label: string; element?: string }[]) ?? []
    const pull = interpolate(progress, [0, .45, .8, 1], [0, 0, 1, 1], { extrapolateRight: 'clamp' })
    return base(<><svg viewBox="0 0 700 300" style={{ width: '90%', alignSelf: 'center' }}><line x1={250 + 55 * (1-pull)} y1="150" x2={450 - 55 * (1-pull)} y2="150" stroke={amber} strokeWidth="12" opacity={pull}/>{[atoms[0] || { label: 'A', element: 'Atom' }, atoms[1] || { label: 'B', element: 'Atom' }].map((atom, i) => <g key={i}><circle cx={250 + i * (200 - 110 * pull)} cy="150" r="58" fill={i ? '#7c3aed' : '#0369a1'} stroke="#e0f2fe" strokeWidth="4"/><text x={250 + i * (200 - 110 * pull)} y="158" textAnchor="middle" fill="white" fontSize="24">{atom.label}</text><text x={250 + i * (200 - 110 * pull)} y="235" textAnchor="middle" fill={ink} fontSize="18">{atom.element}</text></g>)}</svg><div style={{ textAlign: 'center', color: amber, fontSize: 22 }}>{String(props.bond || 'Bond forms as atoms interact')}</div></>)
  }
  if (type === 'SupplyDemand') {
    const demand = (props.demand as {x:number;y:number}[]) ?? []
    const supply = (props.supply as {x:number;y:number}[]) ?? []
    const lines = (points: {x:number;y:number}[], fallback: string) => points.length > 1 ? points.map((p, i) => `${i ? 'L' : 'M'} ${100 + p.x * 5} ${250 - p.y * 5}`).join(' ') : fallback
    const eq = interpolate(progress, [0,.5,1], [0,1,1], { extrapolateRight: 'clamp' })
    return base(<><svg viewBox="0 0 700 320" style={{ width: '90%', alignSelf: 'center' }}><path d="M100 30 V260 H630" fill="none" stroke="#94a3b8" strokeWidth="3"/><path d={lines(demand, 'M 150 50 L 580 240')} fill="none" stroke={cyan} strokeWidth="7"/><path d={lines(supply, 'M 150 240 L 580 50')} fill="none" stroke={amber} strokeWidth="7"/><circle cx="365" cy="150" r={10 + 5 * eq} fill={green}/><text x="560" y="220" fill={cyan} fontSize="20">Demand</text><text x="560" y="72" fill={amber} fontSize="20">Supply</text><text x="385" y="180" fill={green} fontSize="18">equilibrium</text><text x="45" y="45" fill={ink} fontSize="18">Price</text><text x="600" y="292" fill={ink} fontSize="18">Quantity</text></svg><div style={{ textAlign: 'center', fontSize: 18, color: '#94a3b8' }}>Where willingness to buy meets willingness to sell</div></>)
  }
  if (type === 'FieldLines') {
    return base(<svg viewBox="0 0 700 320" style={{ width: '90%', alignSelf: 'center' }}><circle cx="350" cy="155" r="42" fill="#7c3aed" stroke="#c4b5fd" strokeWidth="4"/><text x="350" y="163" textAnchor="middle" fill="white" fontSize="18">{String(props.source || 'SOURCE').slice(0, 12)}</text>{[65,95,125].map((r,i)=><ellipse key={r} cx="350" cy="155" rx={r} ry={r*.72} fill="none" stroke={i === step % 3 ? amber : cyan} strokeWidth="3" strokeDasharray="8 7" transform={`rotate(${progress*360} 350 155)`}/>)}<circle cx={350 + Math.cos(progress*6.28)*145} cy={155 + Math.sin(progress*6.28)*105} r="11" fill={green}/><text x="350" y="300" textAnchor="middle" fill={ink} fontSize="20">{String(props.field || 'Field direction and strength')}</text></svg>)
  }
  if (type === 'CaseStudy') {
    const facts = (props.facts as string[]) ?? []
    const labels = ['FACTS', 'RULE', 'QUESTION', 'REASONED OUTCOME']
    const content = [facts.slice(0, 2).join(' · '), String(props.rule), String(props.question), String(props.outcome || 'Apply the rule to each relevant fact.')]
    return base(<div style={{ width: '80%', alignSelf: 'center', display: 'grid', gap: 10 }}>{labels.map((label, i) => <div key={label} style={{ opacity: progress > i*.22 ? 1 : .25, borderLeft: `5px solid ${i === step ? amber : cyan}`, padding: '10px 18px', background: '#172033', transform: `translateX(${progress > i*.22 ? 0 : -18}px)` }}><div style={{ color: i===step ? amber : cyan, fontSize: 14, letterSpacing: 2 }}>{label}</div><div style={{ fontSize: 19, marginTop: 3 }}>{content[i]}</div></div>)}</div>)
  }
  const boundary = String(props.boundary || 'convergent')
  const convergent = boundary === 'convergent'
  const divergent = boundary === 'divergent'
  const shift = interpolate(progress, [0, 1], [0, 50])
  return base(<><svg viewBox="0 0 700 320" style={{ width: '92%', alignSelf: 'center' }}><path d={convergent ? `M0 120 H${330-shift} L350 190 L390 125 H700 V300 H0 Z` : divergent ? `M0 130 H${330-shift} L350 185 L${390+shift} 130 H700 V300 H0 Z` : 'M0 130 H340 V300 H0 Z M360 130 H700 V300 H360 Z'} fill="#475569" stroke="#94a3b8" strokeWidth="5"/><path d={convergent ? 'M220 80 H330 M480 80 H390' : 'M320 80 H240 M380 80 H460'} stroke={amber} strokeWidth="8" markerEnd="url(#plate-arrow)"/><defs><marker id="plate-arrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10" fill={amber}/></marker></defs><text x="350" y="270" textAnchor="middle" fill={ink} fontSize="23">{boundary.toUpperCase()} PLATE BOUNDARY</text><text x="350" y="45" textAnchor="middle" fill={cyan} fontSize="19">{String(props.direction || 'Plate movement reshapes the crust')}</text></svg><div style={{ textAlign: 'center', color: amber, fontSize: 20 }}>{convergent ? 'Collision uplifts crust or drives subduction' : divergent ? 'Separation creates new crust' : 'Sideways motion stores and releases stress'}</div></>)
}
