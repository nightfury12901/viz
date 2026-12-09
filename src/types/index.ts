// Core database types matching Supabase schema

export type CourseStatus = 'created' | 'processing' | 'outline_ready' | 'generating' | 'ready' | 'failed'
export type DocumentStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type GenerationStatus = 'queued' | 'processing' | 'script_generated' | 'audio_generated' | 'rendering' | 'completed' | 'failed'
export type FileType = 'pdf' | 'ppt' | 'pptx' | 'docx' | 'epub'
export type CardType = 'definition' | 'formula' | 'concept' | 'comparison' | 'fact'
export type ReviewStatus = 'unseen' | 'know_it' | 'needs_revision'

export interface Profile {
  id: string
  full_name: string | null
  email: string
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface Course {
  id: string
  user_id: string
  title: string
  description: string | null
  education_level?: string | null
  status: CourseStatus
  total_lessons: number
  completed_lessons: number
  thumbnail_url: string | null
  created_at: string
  updated_at: string
}

export interface Document {
  id: string
  course_id: string
  filename: string
  file_type: FileType
  storage_path: string
  file_size: number
  processing_status: DocumentStatus
  page_count: number | null
  extracted_content: ExtractedContent | null
  created_at: string
}

export interface ExtractedContent {
  pages: PageContent[]
  headings: string[]
  topics: string[]
  metadata: Record<string, string>
}

export interface PageContent {
  page: number
  text: string
  images?: string[]
  headings?: string[]
}

export interface Chapter {
  id: string
  course_id: string
  title: string
  description: string | null
  position: number
  created_at: string
  lessons?: Lesson[]
}

export interface Lesson {
  id: string
  chapter_id: string
  title: string
  description: string | null
  learning_objectives: string[]
  lesson_script: LessonScript | null
  animation_data: AnimationData | null
  source_references: SourceReference[]
  video_url: string | null
  thumbnail_url: string | null
  duration: number
  generation_status: GenerationStatus
  position: number
  created_at: string
  updated_at: string
}

export interface LessonScript {
  title: string
  introduction: string
  objectives: string[]
  scenes: SceneScript[]
  summary: string
  key_concepts: string[]
  real_world_examples: string[]
  definitions: Definition[]
  pedagogy_plan?: PedagogyPlan
}

export interface PedagogyPlan {
  objective: string
  learner_level: string
  subject: string
  discipline: string
  complexity: 'introductory' | 'intermediate' | 'advanced'
  concept_type: string
  explanation_modality: string
  preferred_animation: string
  core_misconception: string
  hook: string
  visual_metaphor: string
  strategy: string
  explanation_strategy: string
  sequence: string[]
  checkpoints: string[]
  technical_details: string[]
  final_takeaway: string
}

export interface SceneScript {
  id: string
  type: 'intro' | 'concept' | 'animation' | 'example' | 'summary'
  narration: string
  on_screen_text: string
  animation_component?: string
  animation_props?: Record<string, unknown>
  duration_seconds: number
  visual_description?: string
  initial_state?: Record<string, unknown>
  intermediate_states?: Record<string, unknown>[]
  final_state?: Record<string, unknown>
  animation_timing?: string
  camera_instructions?: string
  sound_effect?: string
  checkpoint?: { prompt: string; reveal: string }
}

export interface AnimationData {
  type: AnimationType
  props: Record<string, unknown>
  scenes: AnimationScene[]
}

export type AnimationType =
  | 'NetworkHandshake'
  | 'SlidingWindow'
  | 'BinaryTree'
  | 'Sorting'
  | 'GraphTraversal'
  | 'MathEquation'
  | 'Timeline'
  | 'Flowchart'
  | 'DataStructure'
  | 'ProcessDiagram'
  | 'Generic'
  | 'AndGate'
  | 'OrGate'
  | 'TruthTable'

export interface AnimationScene {
  id: string
  title: string
  description: string
  elements: AnimationElement[]
  duration_frames: number
}

export interface AnimationElement {
  type: 'node' | 'arrow' | 'label' | 'box' | 'highlight' | 'packet'
  id: string
  x: number
  y: number
  text?: string
  color?: string
  size?: number
  from?: string
  to?: string
}

export interface SourceReference {
  document_id: string
  filename: string
  page?: number
  slide?: number
  section?: string
}

export interface Definition {
  term: string
  definition: string
}

export interface Quiz {
  id: string
  lesson_id: string
  title: string
  questions: QuizQuestion[]
  created_at: string
}

export interface QuizQuestion {
  id: string
  type: 'multiple_choice' | 'true_false' | 'conceptual'
  question: string
  options?: string[]
  correct: number | boolean
  explanation: string
}

export interface QuizAttempt {
  id: string
  user_id: string
  quiz_id: string
  score: number
  total_questions: number
  answers: Answer[]
  completed_at: string
}

export interface Answer {
  question_id: string
  selected: number | boolean
  correct: boolean
}

export interface Flashcard {
  id: string
  lesson_id: string
  front: string
  back: string
  card_type: CardType
  created_at: string
}

export interface FlashcardReview {
  id: string
  user_id: string
  flashcard_id: string
  review_status: ReviewStatus
  next_review_at: string
  last_reviewed_at: string | null
  review_count: number
  ease_factor: number
  interval_days: number
}

export interface LessonProgress {
  id: string
  user_id: string
  lesson_id: string
  watched_seconds: number
  completed: boolean
  last_position: number
  updated_at: string
}

export interface AIMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  sources?: SourceReference[]
}

export interface AIConversation {
  id: string
  user_id: string
  course_id: string | null
  lesson_id: string | null
  messages: AIMessage[]
  created_at: string
  updated_at: string
}

export interface RevisionNote {
  id: string
  lesson_id: string
  content: RevisionContent
  created_at: string
}

export interface RevisionContent {
  key_points: string[]
  definitions: Definition[]
  formulas: string[]
  important_facts: string[]
  summary: string
}

// Upload types
export interface UploadFile {
  id: string
  file: File
  name: string
  size: number
  type: FileType
  status: 'pending' | 'uploading' | 'completed' | 'error'
  progress: number
  error?: string
  storageUrl?: string
}

// Course creation
export interface CreateCourseData {
  title: string
  description?: string
  files: UploadFile[]
}

// Outline approval
export interface CourseOutline {
  courseId: string
  title: string
  chapters: ChapterOutline[]
}

export interface ChapterOutline {
  id: string
  title: string
  description?: string
  lessons: LessonOutline[]
  selected: boolean
}

export interface LessonOutline {
  id: string
  title: string
  description?: string
  source_pages?: string
  estimated_duration?: number
  selected: boolean
}
