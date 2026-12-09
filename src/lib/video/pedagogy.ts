import type { LessonRequest } from '@/lib/ai/provider'
import type { LessonScript, PedagogyPlan } from '@/types'

export type TeachingStrategy = 'mathematical-visualization' | 'network-protocol' | 'algorithm-simulation' | 'biological-process' | 'historical-story' | 'economic-simulation' | 'chemical-interaction' | 'mechanical-cycle' | 'electromagnetic-field' | 'legal-case-analysis' | 'geographical-process' | 'logical-demonstration' | 'general-cause-effect'

export const ANIMATION_REGISTRY = {
  AndGate: { required: ['scenarios'], description: 'Two independent inputs flow through a logical AND gate to a changing output.' },
  OrGate: { required: ['scenarios'], description: 'Two independent inputs flow through a logical OR gate to a changing output.' },
  TruthTable: { required: ['rows', 'operator'], description: 'A complete, labeled truth table reveals every input combination and the computed result.' },
  Mechanism: { required: ['stages'], description: 'A machine part moves through a physically ordered cycle.' },
  Circulation: { required: ['stages'], description: 'Blood moves through the heart, lungs, and body in sequence.' },
  Photosynthesis: { required: ['stages'], description: 'Light, water, and carbon dioxide enter a leaf and become glucose and oxygen.' },
  BinarySearch: { required: ['values', 'target'], description: 'A sorted range halves around each comparison until the target is found or excluded.' },
  Dijkstra: { required: ['graph', 'source', 'destination'], description: 'Tentative distances improve through the lowest-cost unvisited route.' },
  GraphPlot: { required: ['equation', 'points'], description: 'A plotted mathematical relationship grows along axes and an output point traces it.' },
  HistoricalStory: { required: ['events'], description: 'A timeline reveals contextual events and causal links.' },
  MolecularBond: { required: ['atoms', 'bond'], description: 'Atoms move together as a bond forms or changes.' },
  SupplyDemand: { required: ['demand', 'supply'], description: 'Supply and demand curves intersect and respond to price or quantity.' },
  FieldLines: { required: ['source', 'field'], description: 'A source creates a visible field with moving test particles.' },
  CaseStudy: { required: ['facts', 'rule', 'question'], description: 'A case presents facts, applies a rule, and reveals a reasoned outcome.' },
  PlateTectonics: { required: ['boundary', 'direction'], description: 'Tectonic plates move at a boundary and reshape the surface.' },
  NetworkHandshake: { required: ['steps'], description: 'Packets travel between network endpoints in protocol order.' },
  Sorting: { required: ['initialArray', 'algorithm'], description: 'Array values compare and move through an algorithm.' },
  Flowchart: { required: ['nodes', 'edges'], description: 'A process builds and advances through connected states.' },
  Timeline: { required: ['events'], description: 'Events appear in chronological order.' },
  Generic: { required: ['steps'], description: 'A constrained sequence of labeled concept states.' },
} as const

export function createPedagogyPlan(lesson: Pick<LessonRequest, 'title' | 'description' | 'content' | 'courseTitle' | 'educationLevel'>): PedagogyPlan {
  const text = `${lesson.title} ${lesson.description ?? ''} ${lesson.content.slice(0, 1800)}`.toLowerCase()
  const matches = (pattern: RegExp) => pattern.test(text)
  const discipline = matches(/contract|tort|statute|jurisprudence|legal case/) ? 'Law'
    : matches(/supply|demand|market|inflation|economics|economy/) ? 'Economics'
      : matches(/bond|molecule|reaction|atom|chemistry|chemical/) ? 'Chemistry'
        : matches(/blood|circulation|photosynthesis|cell|biology|organism|chlorophyll/) ? 'Biology and Life Sciences'
          : matches(/engine|combustion|mechanical|turbine|thermodynamic/) ? 'Mechanical Engineering'
            : matches(/plate|tectonic|geography|climate|landform/) ? 'Geography and Earth Science'
              : matches(/induction|magnetic|electromagnetic|circuit|voltage|current/) ? 'Physics and Electrical Engineering'
                : matches(/history|war|revolution|century|industrial/) ? 'History'
                  : matches(/calculus|equation|function|matrix|probability|geometry|derivative|integral/) ? 'Mathematics'
                    : matches(/tcp|handshake|network|packet|routing|osi/) ? 'Computer Networks'
                      : matches(/binary search|dijkstra|sorting|algorithm|tree|graph traversal/) ? 'Computer Science' : 'Interdisciplinary or emerging subject'
  const strategy: TeachingStrategy = /conjunction|disjunction|boolean|logic gate|truth table|logical operator/.test(text) ? 'logical-demonstration'
    : discipline === 'Law' ? 'legal-case-analysis'
      : discipline === 'Economics' ? 'economic-simulation'
        : discipline === 'Chemistry' ? 'chemical-interaction'
          : discipline === 'Biology and Life Sciences' ? 'biological-process'
            : discipline === 'Mechanical Engineering' ? 'mechanical-cycle'
              : discipline === 'Geography and Earth Science' ? 'geographical-process'
                : discipline === 'Physics and Electrical Engineering' ? 'electromagnetic-field'
                  : discipline === 'History' ? 'historical-story'
                    : discipline === 'Mathematics' ? 'mathematical-visualization'
                      : discipline === 'Computer Networks' ? 'network-protocol'
                        : discipline === 'Computer Science' ? 'algorithm-simulation' : 'general-cause-effect'
  const details = lesson.content.match(/(?:\b[A-Z][A-Za-z0-9-]{2,}\b|\b\w+\s*(?:=|∧|→|≤|≥)\s*[^\n.;]{1,60})/g) ?? []
  const level = lesson.educationLevel || inferEducationLevel(text)
  const complexity = /graduate|postgraduate|doctoral|advanced|rigorous|derive|proof/.test(text) ? 'advanced' : /introductory|fundamental|basic|beginner/.test(text) ? 'introductory' : 'intermediate'
  const conceptType = strategy === 'historical-story' ? 'historical cause and consequence' : strategy === 'legal-case-analysis' ? 'rule application and legal reasoning' : strategy === 'economic-simulation' ? 'dynamic system and equilibrium' : strategy === 'chemical-interaction' ? 'particle interaction and transformation' : strategy === 'mechanical-cycle' ? 'mechanism and ordered physical cycle' : strategy === 'biological-process' ? 'biological flow and system' : strategy === 'geographical-process' ? 'spatial process and landform change' : strategy === 'mathematical-visualization' ? 'quantitative relationship' : strategy === 'electromagnetic-field' ? 'physical field and interaction' : strategy === 'logical-demonstration' ? 'formal rule and truth conditions' : 'process and cause-effect'
  const modality = strategy === 'historical-story' ? 'contextual timeline with causal narrative' : strategy === 'legal-case-analysis' ? 'case-study storytelling with rule application' : strategy === 'economic-simulation' ? 'interactive market simulation and graph' : strategy === 'chemical-interaction' ? 'particle-level molecular animation' : strategy === 'mechanical-cycle' ? 'moving mechanism and cutaway sequence' : strategy === 'biological-process' ? 'anatomical flow visualization' : strategy === 'geographical-process' ? 'spatial map and moving boundary simulation' : strategy === 'mathematical-visualization' ? 'graph and changing quantitative values' : strategy === 'electromagnetic-field' ? 'field-line simulation and moving test particle' : strategy === 'network-protocol' ? 'messages moving between endpoints' : strategy === 'algorithm-simulation' ? 'concrete values advancing through algorithm states' : 'concrete scenario with visible cause and effect'
  const preferredAnimation = /binary search/.test(text) ? 'BinarySearch' : /dijkstra/.test(text) ? 'Dijkstra' : /photosynthesis/.test(text) ? 'Photosynthesis' : /disjunction|or gate|logical or|inclusive or|\bp\s*∨\s*q/.test(text) ? 'OrGate' : strategy === 'logical-demonstration' ? 'AndGate' : strategy === 'historical-story' ? 'HistoricalStory' : strategy === 'legal-case-analysis' ? 'CaseStudy' : strategy === 'economic-simulation' ? 'SupplyDemand' : strategy === 'chemical-interaction' ? 'MolecularBond' : strategy === 'mechanical-cycle' ? 'Mechanism' : strategy === 'biological-process' ? 'Circulation' : strategy === 'geographical-process' ? 'PlateTectonics' : strategy === 'mathematical-visualization' ? 'GraphPlot' : strategy === 'electromagnetic-field' ? 'FieldLines' : strategy === 'network-protocol' ? 'NetworkHandshake' : strategy === 'algorithm-simulation' ? 'Sorting' : 'Generic'
  return {
    objective: lesson.description || `Explain how ${lesson.title} works and when it is useful.`,
    learner_level: level,
    subject: discipline,
    discipline,
    complexity,
    concept_type: conceptType,
    explanation_modality: modality,
    preferred_animation: preferredAnimation,
    core_misconception: 'Learners may memorize the label without understanding how the parts produce the result.',
    hook: `What problem does ${lesson.title} help explain, and what changes if one key condition changes?`,
    visual_metaphor: modality,
    strategy,
    explanation_strategy: 'Start with a concrete problem, demonstrate state changes, then name the formal mechanism and connect each step to source terminology.',
    sequence: ['Curiosity hook', 'Relatable problem', 'Build intuition', 'Animate the mechanism', 'Name the technical rule', 'Work a grounded example', 'Prediction checkpoint', 'Conceptual recap'],
    checkpoints: ['Pause before a meaningful state change and ask the learner to predict the result.'],
    technical_details: [...new Set(details)].slice(0, 12),
    final_takeaway: `${lesson.title} is understood by tracing how its inputs and rules produce its outcome.`,
  }
}

export function selectTeachingStrategy(lesson: Parameters<typeof createPedagogyPlan>[0]) {
  const plan = createPedagogyPlan(lesson)
  return { discipline: plan.discipline, level: plan.learner_level, conceptType: plan.concept_type, modality: plan.explanation_modality, animation: plan.preferred_animation }
}

function inferEducationLevel(text: string): string {
  if (/primary school|elementary|grade [1-5]|ages? (?:6|7|8|9|10)/.test(text)) return 'Primary school'
  if (/middle school|grade [6-8]/.test(text)) return 'Middle school'
  if (/high school|secondary|grade (9|10|11|12)|higher secondary/.test(text)) return 'Secondary or higher secondary'
  if (/postgraduate|graduate school|master.s|doctoral|phd/.test(text)) return 'Postgraduate or professional'
  if (/undergraduate|university|college|bachelor/.test(text)) return 'Undergraduate'
  if (/vocational|professional certification|workplace|industry training/.test(text)) return 'Professional or vocational'
  return 'General learner; foundational explanation with terminology adapted to source complexity'
}

export function validateLessonScript(script: LessonScript): LessonScript {
  if (!script || !Array.isArray(script.scenes) || script.scenes.length < 3) throw new Error('Lesson plan must contain at least three scenes.')
  const seen = new Set<string>()
  for (const scene of script.scenes) {
    if (!scene.id || seen.has(scene.id)) throw new Error('Lesson scenes must have unique IDs.')
    seen.add(scene.id)
    if (!scene.narration?.trim() || !Number.isFinite(scene.duration_seconds) || scene.duration_seconds < 3) throw new Error(`Scene ${scene.id} has invalid narration or duration.`)
    if (scene.animation_component && !(scene.animation_component in ANIMATION_REGISTRY)) throw new Error(`Unsupported animation component: ${scene.animation_component}`)
    const component = scene.animation_component as keyof typeof ANIMATION_REGISTRY | undefined
    if (component) for (const key of ANIMATION_REGISTRY[component].required) if (!(key in (scene.animation_props ?? {}))) throw new Error(`Scene ${scene.id} is missing ${key} for ${component}.`)
    if (component === 'AndGate' || component === 'OrGate') {
      const scenarios = scene.animation_props?.scenarios as { p?: unknown; q?: unknown; output?: unknown }[]
      const expected = component === 'AndGate' ? (p: boolean, q: boolean) => p && q : (p: boolean, q: boolean) => p || q
      if (!Array.isArray(scenarios) || scenarios.length !== 4 || scenarios.some(row => typeof row.p !== 'boolean' || typeof row.q !== 'boolean' || row.output !== expected(row.p, row.q)) || new Set(scenarios.map(row => `${row.p},${row.q}`)).size !== 4) {
        throw new Error(`Scene ${scene.id} has an incomplete or inaccurate ${component} truth table.`)
      }
    }
    if (component === 'TruthTable') validateTruthTable(scene.id, scene.animation_props)
    if (scene.animation_component) scene.animation_timing ??= 'Animate the stated inputs or states in the order described by the narration.'
  }
  if (!script.pedagogy_plan) throw new Error('Lesson is missing its pedagogical plan.')
  const timedVisualScenes = script.scenes.filter(s => s.animation_component).length
  if (timedVisualScenes < 2) throw new Error('Lesson needs at least two visual teaching scenes.')
  if (/conjunction/i.test(script.title)) {
    const narration = script.scenes.map(scene => scene.narration).join(' ').toLowerCase()
    if (!script.scenes.some(scene => scene.type === 'intro') || !script.scenes.some(scene => scene.type === 'example') || !script.scenes.some(scene => scene.type === 'summary')) throw new Error('Conjunction benchmark must include a hook, practical example, and conceptual recap.')
    if (!narration.includes('p ∧ q') || !script.scenes.some(scene => scene.animation_component === 'TruthTable') || !script.scenes.some(scene => scene.checkpoint)) throw new Error('Conjunction benchmark must teach P ∧ Q, render a complete truth table, and include a prediction checkpoint.')
    if (!script.scenes.some(scene => scene.animation_component === 'AndGate' && scene.animation_props?.phase === 'demonstration')) throw new Error('Conjunction benchmark must animate changing inputs through an AND gate.')
  }
  if (/disjunction/i.test(script.title)) {
    const narration = script.scenes.map(scene => scene.narration).join(' ').toLowerCase()
    if (!narration.includes('p ∨ q') || !script.scenes.some(scene => scene.animation_component === 'TruthTable') || !script.scenes.some(scene => scene.animation_component === 'OrGate')) {
      throw new Error('Disjunction lessons must animate an OR gate and render a complete P ∨ Q truth table.')
    }
  }
  return script
}

function validateTruthTable(sceneId: string, props?: Record<string, unknown>) {
  const operation = String(props?.operator ?? '').toLowerCase()
  const rows = props?.rows as { p?: unknown; q?: unknown; output?: unknown }[]
  const expected = operation === 'and' ? (p: boolean, q: boolean) => p && q : operation === 'or' ? (p: boolean, q: boolean) => p || q : null
  if (!expected || !Array.isArray(rows) || rows.length !== 4 || rows.some(row => typeof row.p !== 'boolean' || typeof row.q !== 'boolean' || row.output !== expected(row.p, row.q)) || new Set(rows.map(row => `${row.p},${row.q}`)).size !== 4) {
    throw new Error(`Scene ${sceneId} must contain all four correctly evaluated rows for an AND or OR truth table.`)
  }
}

export function evaluateLessonQuality(script: LessonScript) {
  const scenes = script.scenes
  const meaningfulEvents = scenes.reduce((sum, scene) => {
    const props = scene.animation_props ?? {}
    const structuredCount = (...keys: string[]) => keys.reduce((n, key) => n + (Array.isArray(props[key]) ? (props[key] as unknown[]).length : 0), 0)
    const events = structuredCount('scenarios', 'steps', 'events', 'nodes', 'initialArray', 'stages', 'points', 'atoms', 'facts', 'demand', 'supply')
    return sum + (scene.animation_component ? Math.max(1, events) : 0)
  }, 0)
  const narratedVisuals = scenes.filter(scene => scene.animation_component && scene.narration.length > 35).length
  const score = Math.min(100, Math.round((Math.min(meaningfulEvents, 8) / 8) * 50 + (narratedVisuals / Math.max(1, scenes.length)) * 30 + (script.pedagogy_plan?.checkpoints.length ? 10 : 0) + (scenes.some(s => s.type === 'example') ? 10 : 0)))
  const issues = [
    ...(scenes.length < 5 ? ['Add enough distinct teaching beats for a beginning, mechanism, example, and recap.'] : []),
    ...(meaningfulEvents < 4 ? ['Too few meaningful visual state changes.'] : []),
    ...(narratedVisuals < 2 ? ['Narration is not sufficiently paired with animated scenes.'] : []),
    ...(scenes.filter(s => !s.animation_component).length > scenes.length / 2 ? ['Most scenes rely on static layouts.'] : []),
  ]
  return { score, meaningful_events: meaningfulEvents, issues }
}
