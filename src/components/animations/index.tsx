'use client'

/**
 * Animation Component Registry
 * Each component accepts structured props and renders a visual educational explanation.
 * These are used by the AI lesson generation engine to create animated video scenes.
 */

import { useEffect, useRef, useState } from 'react'

// ============================================================
// FLOWCHART ANIMATION
// ============================================================
interface FlowchartNode {
  id: string
  label: string
  x: number
  y: number
  color?: string
  shape?: 'rect' | 'diamond' | 'circle'
}

interface FlowchartEdge {
  from: string
  to: string
  label?: string
}

export function FlowchartAnimation({
  nodes = [],
  edges = [],
  title,
  animated = true
}: {
  nodes: FlowchartNode[]
  edges: FlowchartEdge[]
  title?: string
  animated?: boolean
}) {
  const [visibleNodes, setVisibleNodes] = useState<string[]>(animated ? [] : nodes.map(n => n.id))
  const [visibleEdges, setVisibleEdges] = useState<number>(animated ? 0 : edges.length)

  useEffect(() => {
    if (!animated) return
    nodes.forEach((n, i) => {
      setTimeout(() => setVisibleNodes(prev => [...prev, n.id]), i * 400 + 300)
    })
    setTimeout(() => {
      edges.forEach((_, i) => {
        setTimeout(() => setVisibleEdges(i + 1), i * 300)
      })
    }, nodes.length * 400 + 500)
  }, [animated, nodes, edges])

  const nodeMap = new Map(nodes.map(n => [n.id, n]))

  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-4">
      {title && <p className="text-sm font-semibold text-gray-700 mb-3 text-center">{title}</p>}
      <svg viewBox="0 0 600 300" className="w-full h-auto">
        <defs>
          <marker id="arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#6366f1" />
          </marker>
        </defs>

        {/* Edges */}
        {edges.slice(0, visibleEdges).map((edge, i) => {
          const from = nodeMap.get(edge.from)
          const to = nodeMap.get(edge.to)
          if (!from || !to) return null
          return (
            <g key={i}>
              <line
                x1={from.x + 50} y1={from.y + 20}
                x2={to.x + 50} y2={to.y + 20}
                stroke="#6366f1" strokeWidth="2"
                markerEnd="url(#arrow)"
                className="transition-all duration-300"
              />
              {edge.label && (
                <text x={(from.x + to.x) / 2 + 55} y={(from.y + to.y) / 2 + 15} className="text-xs" fill="#6b7280" fontSize="11" textAnchor="middle">
                  {edge.label}
                </text>
              )}
            </g>
          )
        })}

        {/* Nodes */}
        {nodes.map(node => {
          const visible = visibleNodes.includes(node.id)
          return (
            <g
              key={node.id}
              transform={`translate(${node.x}, ${node.y})`}
              opacity={visible ? 1 : 0}
              style={{ transition: 'opacity 0.4s ease' }}>
              <rect width="100" height="40" rx="8"
                fill={node.color ?? '#ede9fe'}
                stroke="#6366f1" strokeWidth="1.5" />
              <text x="50" y="25" textAnchor="middle" fill="#4c1d95" fontSize="12" fontWeight="600">
                {node.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ============================================================
// NETWORK HANDSHAKE ANIMATION (TCP Three-Way)
// ============================================================
export function NetworkHandshakeAnimation({ steps }: {
  steps: { from: string; to: string; label: string; color?: string }[]
}) {
  const [currentStep, setCurrentStep] = useState(0)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    if (currentStep >= steps.length) { setPlaying(false); return }
    const timer = setTimeout(() => setCurrentStep(s => s + 1), 1200)
    return () => clearTimeout(timer)
  }, [playing, currentStep, steps.length])

  const entities = [...new Set(steps.flatMap(s => [s.from, s.to]))]

  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-700">Network Communication</p>
        <button
          onClick={() => { setCurrentStep(0); setPlaying(true) }}
          className="rounded-lg bg-violet-100 px-3 py-1.5 text-xs font-medium text-violet-700 hover:bg-violet-200">
          {playing ? '⏸ Playing…' : '▶ Animate'}
        </button>
      </div>
      <svg viewBox="0 0 500 220" className="w-full h-auto">
        {/* Entity labels */}
        {entities.map((entity, i) => (
          <g key={entity}>
            <rect x={i * 200 + 150} y={20} width={80} height={30} rx={8} fill="#ede9fe" />
            <text x={i * 200 + 190} y={40} textAnchor="middle" fontSize={13} fontWeight={600} fill="#4c1d95">{entity}</text>
            <line x1={i * 200 + 190} y1={50} x2={i * 200 + 190} y2={200} stroke="#e5e7eb" strokeWidth={2} strokeDasharray="4 2" />
          </g>
        ))}

        {/* Arrows for each step */}
        {steps.slice(0, currentStep).map((step, i) => {
          const fromIdx = entities.indexOf(step.from)
          const toIdx = entities.indexOf(step.to)
          const x1 = fromIdx * 200 + 190
          const x2 = toIdx * 200 + 190
          const y = 70 + i * 40
          const goingRight = x2 > x1
          return (
            <g key={i} style={{ animation: 'fadeIn 0.4s ease' }}>
              <defs>
                <marker id={`arr-${i}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <polygon points="0 0, 8 3, 0 6" fill={step.color ?? '#6366f1'} />
                </marker>
              </defs>
              <line x1={x1} y1={y} x2={x2} y2={y}
                stroke={step.color ?? '#6366f1'} strokeWidth={2}
                markerEnd={`url(#arr-${i})`} />
              <text x={(x1 + x2) / 2} y={y - 6} textAnchor="middle" fontSize={11} fill="#374151" fontWeight={500}>
                {step.label}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="mt-2 flex gap-2 justify-center">
        {steps.map((s, i) => (
          <div key={i} className={`h-2 rounded-full transition-all ${i < currentStep ? 'w-6 bg-violet-500' : 'w-2 bg-gray-200'}`} />
        ))}
      </div>
    </div>
  )
}

// ============================================================
// TIMELINE ANIMATION
// ============================================================
export function TimelineAnimation({ events }: {
  events: { year: string; title: string; description: string; color?: string }[]
}) {
  const [visible, setVisible] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setVisible(v => Math.min(v + 1, events.length))
    }, 600)
    return () => clearInterval(timer)
  }, [events.length])

  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-5">
      <div className="relative">
        <div className="absolute left-16 top-0 bottom-0 w-0.5 bg-gray-200" />
        <div className="space-y-6">
          {events.map((event, i) => (
            <div
              key={i}
              className="relative flex gap-4 transition-all duration-500"
              style={{ opacity: i < visible ? 1 : 0, transform: `translateX(${i < visible ? 0 : -20}px)` }}>
              <div className="w-14 shrink-0 text-right text-xs font-bold text-gray-500 pt-1">{event.year}</div>
              <div className="relative flex items-start gap-3">
                <div className="relative z-10 mt-1 h-3 w-3 rounded-full border-2 border-white shadow-sm"
                  style={{ backgroundColor: event.color ?? '#8b5cf6' }} />
                <div>
                  <p className="text-sm font-semibold text-gray-900">{event.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{event.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ============================================================
// SORTING VISUALIZER
// ============================================================
export function SortingVisualizer({ initialArray, algorithm }: {
  initialArray: number[]
  algorithm: 'bubble' | 'selection' | 'insertion'
}) {
  const [array, setArray] = useState([...initialArray])
  const [comparing, setComparing] = useState<number[]>([])
  const [sorted, setSorted] = useState<number[]>([])
  const [running, setRunning] = useState(false)

  const bubbleSort = async (arr: number[]) => {
    const a = [...arr]
    for (let i = 0; i < a.length - 1; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        setComparing([j, j + 1])
        await new Promise(r => setTimeout(r, 300))
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]]
          setArray([...a])
        }
      }
      setSorted(prev => [...prev, a.length - 1 - i])
    }
    setSorted(a.map((_, i) => i))
    setComparing([])
  }

  const start = async () => {
    if (running) return
    setRunning(true)
    setSorted([])
    setComparing([])
    setArray([...initialArray])
    await bubbleSort([...initialArray])
    setRunning(false)
  }

  const max = Math.max(...array)

  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-700 capitalize">{algorithm} Sort</p>
        <button onClick={start} disabled={running}
          className="rounded-lg bg-violet-100 px-3 py-1.5 text-xs font-medium text-violet-700 hover:bg-violet-200 disabled:opacity-50">
          {running ? 'Sorting…' : '▶ Start'}
        </button>
      </div>
      <div className="flex items-end justify-center gap-1.5 h-32">
        {array.map((val, i) => (
          <div
            key={i}
            className="flex flex-col items-center justify-end flex-1 gap-1 transition-all duration-200">
            <span className="text-xs text-gray-500">{val}</span>
            <div
              className="w-full rounded-t-lg transition-all duration-200"
              style={{
                height: `${(val / max) * 90}%`,
                backgroundColor: sorted.includes(i) ? '#10b981' :
                  comparing.includes(i) ? '#f59e0b' : '#8b5cf6'
              }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================================
// GENERIC CONCEPT ANIMATION
// ============================================================
export function GenericConceptAnimation({ title, steps, style = 'steps' }: {
  title: string
  steps: { label: string; description?: string; icon?: string }[]
  style?: 'steps' | 'concept' | 'comparison'
}) {
  const [current, setCurrent] = useState(-1)

  useEffect(() => {
    steps.forEach((_, i) => {
      setTimeout(() => setCurrent(i), i * 600 + 300)
    })
  }, [steps])

  return (
    <div className="rounded-2xl bg-gradient-to-br from-violet-50 to-indigo-50 border border-violet-100 p-5">
      <p className="mb-4 text-center text-sm font-semibold text-violet-800">{title}</p>
      <div className={`grid gap-3 ${steps.length <= 2 ? 'grid-cols-2' : steps.length <= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {steps.map((step, i) => (
          <div
            key={i}
            className="rounded-xl bg-white border border-violet-100 p-3 text-center shadow-sm transition-all duration-500"
            style={{ opacity: i <= current ? 1 : 0.2, transform: `scale(${i <= current ? 1 : 0.95})` }}>
            {step.icon && <div className="text-2xl mb-1">{step.icon}</div>}
            <p className="text-xs font-semibold text-gray-800">{step.label}</p>
            {step.description && <p className="text-xs text-gray-500 mt-0.5">{step.description}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================================
// ANIMATION REGISTRY
// Maps animation type names (from AI) to React components
// ============================================================
export const ANIMATION_REGISTRY: Record<string, React.ComponentType<any>> = {
  Flowchart: FlowchartAnimation,
  FlowchartAnimation: FlowchartAnimation,
  NetworkHandshake: NetworkHandshakeAnimation,
  NetworkHandshakeAnimation: NetworkHandshakeAnimation,
  Timeline: TimelineAnimation,
  TimelineAnimation: TimelineAnimation,
  Sorting: SortingVisualizer,
  SortingVisualizer: SortingVisualizer,
  Generic: GenericConceptAnimation,
  GenericConceptAnimation: GenericConceptAnimation,
}

export function AnimationPlayer({ type, props }: { type: string; props: Record<string, unknown> }) {
  const Component = ANIMATION_REGISTRY[type]
  if (!Component) {
    return (
      <div className="rounded-2xl bg-gray-50 border border-gray-200 p-8 text-center text-sm text-gray-400">
        Animation type "{type}" not found
      </div>
    )
  }
  return <Component {...props} />
}
