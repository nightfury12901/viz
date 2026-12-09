/**
 * Mock AI Provider
 * Used when USE_MOCK_AI=true or no API key is configured.
 * Generates realistic-looking educational content without requiring real API credentials.
 * This is clearly labeled as MOCK/DEMO content.
 */

import type { LessonScript, CourseOutline, ChapterOutline, Flashcard, QuizQuestion } from '@/types'

export interface AIProvider {
  generateCourseOutline(documents: DocumentSummary[]): Promise<CourseOutlineResult>
  generateLessonScript(lesson: LessonRequest): Promise<LessonScript>
  generateFlashcards(lesson: LessonRequest): Promise<FlashcardData[]>
  generateQuiz(lesson: LessonRequest): Promise<QuizQuestion[]>
  generateRevisionNotes(lesson: LessonRequest): Promise<RevisionNotesData>
  answerQuestion(context: QAContext): Promise<QAResponse>
  generateAlternativeExplanation(lesson: LessonScript): Promise<string>
}

export interface DocumentSummary {
  filename: string
  content: string
  pageCount: number
}

export interface LessonRequest {
  title: string
  description?: string
  content: string
  courseTitle: string
  sourceReferences: { filename: string; pages: string }[]
}

export interface CourseOutlineResult {
  chapters: {
    title: string
    description: string
    lessons: {
      title: string
      description: string
      estimated_duration: number
    }[]
  }[]
}

export interface FlashcardData {
  front: string
  back: string
  card_type: 'definition' | 'formula' | 'concept' | 'comparison' | 'fact'
}

export interface RevisionNotesData {
  key_points: string[]
  definitions: { term: string; definition: string }[]
  formulas: string[]
  important_facts: string[]
  summary: string
}

export interface QAContext {
  question: string
  courseTitle: string
  lessonTitle?: string
  documentContent: string
}

export interface QAResponse {
  answer: string
  sources: { filename: string; page?: number }[]
  fromDocument: boolean
}

// Mock implementation
class MockAIProvider implements AIProvider {
  private isDemoMode = true

  async generateCourseOutline(documents: DocumentSummary[]): Promise<CourseOutlineResult> {
    // Simulate processing delay
    await delay(1500)

    const docNames = documents.map(d => d.filename.replace(/\.[^.]+$/, ''))

    return {
      chapters: [
        {
          title: `Introduction to ${docNames[0] || 'the Subject'}`,
          description: 'Foundational concepts and overview',
          lessons: [
            { title: 'What is this subject?', description: 'High-level overview and motivation', estimated_duration: 180 },
            { title: 'Key terminology', description: 'Important terms and definitions', estimated_duration: 240 },
            { title: 'Historical context', description: 'Background and evolution', estimated_duration: 200 },
          ]
        },
        {
          title: 'Core Concepts',
          description: 'Fundamental principles and theories',
          lessons: [
            { title: 'Fundamental principles', description: 'The core ideas and rules', estimated_duration: 300 },
            { title: 'Models and frameworks', description: 'Conceptual models', estimated_duration: 260 },
            { title: 'Real-world applications', description: 'Practical examples', estimated_duration: 220 },
          ]
        },
        {
          title: 'Advanced Topics',
          description: 'In-depth exploration of complex ideas',
          lessons: [
            { title: 'Advanced concepts', description: 'Building on the fundamentals', estimated_duration: 320 },
            { title: 'Case studies', description: 'Real-world scenarios', estimated_duration: 280 },
            { title: 'Common challenges', description: 'Problems and solutions', estimated_duration: 240 },
          ]
        }
      ]
    }
  }

  async generateLessonScript(lesson: LessonRequest): Promise<LessonScript> {
    await delay(2000)

    return {
      title: lesson.title,
      introduction: `Welcome to this lesson on "${lesson.title}". In the next few minutes, you'll gain a clear understanding of this important concept from ${lesson.courseTitle}.`,
      objectives: [
        `Understand the core concept of ${lesson.title}`,
        'Apply this knowledge to real-world scenarios',
        'Connect this concept to related topics in the course',
      ],
      scenes: [
        {
          id: 'scene-1',
          type: 'intro',
          narration: `Today we're going to explore ${lesson.title}. This is a fundamental concept that you'll encounter throughout your studies in ${lesson.courseTitle}.`,
          on_screen_text: lesson.title,
          duration_seconds: 15,
        },
        {
          id: 'scene-2',
          type: 'concept',
          narration: `Let's start with the basics. ${lesson.description || `${lesson.title} is a key concept in this field.`}`,
          on_screen_text: `📚 ${lesson.title}\n\nCore Definition`,
          animation_component: 'Generic',
          animation_props: { style: 'concept' },
          duration_seconds: 30,
        },
        {
          id: 'scene-3',
          type: 'animation',
          narration: `To understand this better, let's look at a visual breakdown. Notice how the components interact with each other.`,
          on_screen_text: 'Visual Breakdown',
          animation_component: 'Flowchart',
          animation_props: {
            nodes: [
              { id: '1', label: 'Input', x: 100, y: 150 },
              { id: '2', label: 'Process', x: 300, y: 150 },
              { id: '3', label: 'Output', x: 500, y: 150 },
            ],
            edges: [
              { from: '1', to: '2' },
              { from: '2', to: '3' },
            ]
          },
          duration_seconds: 40,
        },
        {
          id: 'scene-4',
          type: 'example',
          narration: `Here's a real-world example that makes this concept easy to remember. Think of it like something you encounter every day...`,
          on_screen_text: '💡 Real-World Example',
          duration_seconds: 35,
        },
        {
          id: 'scene-5',
          type: 'summary',
          narration: `Let's recap what we've learned. ${lesson.title} is a crucial concept with practical applications. Remember the key points we covered today.`,
          on_screen_text: `✅ Key Takeaways\n\n• Core concept explained\n• Visual demonstration\n• Real-world application`,
          duration_seconds: 25,
        },
      ],
      summary: `In this lesson, we covered ${lesson.title}, including its definition, visual representation, and real-world applications. This knowledge forms an important foundation for the rest of ${lesson.courseTitle}.`,
      key_concepts: [lesson.title, 'Core principles', 'Real-world applications'],
      real_world_examples: [
        'Everyday analogy connecting the concept to familiar experiences',
        'Industry application showing practical use'
      ],
      definitions: [
        { term: lesson.title, definition: `A fundamental concept in ${lesson.courseTitle} that...` },
      ]
    }
  }

  async generateFlashcards(lesson: LessonRequest): Promise<FlashcardData[]> {
    await delay(1000)

    return [
      {
        front: `What is ${lesson.title}?`,
        back: `${lesson.title} is a key concept in ${lesson.courseTitle}. ${lesson.description || 'It refers to fundamental principles in the subject.'}`,
        card_type: 'definition'
      },
      {
        front: `What are the main components of ${lesson.title}?`,
        back: 'The main components include: (1) Core principles, (2) Practical applications, and (3) Related concepts',
        card_type: 'concept'
      },
      {
        front: `Why is ${lesson.title} important?`,
        back: `Understanding ${lesson.title} is essential because it forms the foundation for advanced topics and has direct real-world applications.`,
        card_type: 'fact'
      },
      {
        front: `How does ${lesson.title} relate to ${lesson.courseTitle}?`,
        back: `${lesson.title} is a core building block in ${lesson.courseTitle}, connecting to multiple other concepts and enabling practical problem-solving.`,
        card_type: 'concept'
      }
    ]
  }

  async generateQuiz(lesson: LessonRequest): Promise<QuizQuestion[]> {
    await delay(800)

    return [
      {
        id: 'q1',
        type: 'multiple_choice',
        question: `Which of the following best describes ${lesson.title}?`,
        options: [
          `A fundamental concept in ${lesson.courseTitle}`,
          'An advanced topic only for experts',
          'A deprecated technique no longer used',
          'An optional component of the subject'
        ],
        correct: 0,
        explanation: `${lesson.title} is indeed a fundamental concept in ${lesson.courseTitle}, forming the basis for many advanced topics.`
      },
      {
        id: 'q2',
        type: 'true_false',
        question: `${lesson.title} has practical real-world applications.`,
        correct: true,
        explanation: `Correct! ${lesson.title} has numerous practical applications in real-world scenarios, which is why it's an important topic to study.`
      },
      {
        id: 'q3',
        type: 'multiple_choice',
        question: `What is the primary purpose of understanding ${lesson.title}?`,
        options: [
          'To memorize facts for exams only',
          'To apply concepts to solve real problems',
          'To read documentation faster',
          'To skip learning advanced topics'
        ],
        correct: 1,
        explanation: `The primary goal is to apply ${lesson.title} concepts to solve real problems, which is the essence of learning in ${lesson.courseTitle}.`
      }
    ]
  }

  async generateRevisionNotes(lesson: LessonRequest): Promise<RevisionNotesData> {
    await delay(800)

    return {
      key_points: [
        `${lesson.title} is a fundamental concept in ${lesson.courseTitle}`,
        'Understanding the core principles enables practical problem-solving',
        'Real-world applications demonstrate the concept\'s importance',
        'Connection to related topics strengthens overall understanding'
      ],
      definitions: [
        { term: lesson.title, definition: `A core concept in ${lesson.courseTitle} involving fundamental principles and practical applications.` }
      ],
      formulas: [],
      important_facts: [
        `${lesson.title} has been a key area of study in ${lesson.courseTitle}`,
        'Multiple real-world scenarios apply this concept directly'
      ],
      summary: `${lesson.title} is an essential topic in ${lesson.courseTitle}. Understanding it requires grasping the core definition, visual representation, and practical applications. This knowledge connects to advanced topics covered later in the course.`
    }
  }

  async answerQuestion(context: QAContext): Promise<QAResponse> {
    await delay(1200)

    return {
      answer: `[DEMO MODE] Based on the course materials for "${context.courseTitle}", here's what I found about "${context.question}":\n\nThe materials suggest that this topic involves several key principles. The concept connects to ${context.lessonTitle ? `the "${context.lessonTitle}" lesson` : 'the core curriculum'} and builds on fundamental ideas covered in the course.\n\n*Note: This is a demo response. Connect a real AI provider (OpenAI or Gemini) for accurate document-grounded answers.*`,
      sources: [{ filename: 'Demo material', page: 1 }],
      fromDocument: false
    }
  }

  async generateAlternativeExplanation(lesson: LessonScript): Promise<string> {
    await delay(1000)

    return `[DEMO MODE] Let me explain "${lesson.title}" in a different way:\n\nImagine you're ${lesson.title.toLowerCase().includes('network') ? 'sending a letter through the postal system' : 'organizing a library'}. Each step in the process maps directly to the concept we're studying. This analogy helps make the abstract concrete and memorable.\n\n*Note: This is a demo response. Connect a real AI provider for personalized explanations.*`
  }
}

export class RealAIProvider implements AIProvider {
  private apiKey: string
  private provider: 'openai' | 'gemini'

  constructor(apiKey: string, provider: 'openai' | 'gemini' = 'openai') {
    this.apiKey = apiKey
    this.provider = provider
  }

  async generateCourseOutline(documents: DocumentSummary[]): Promise<CourseOutlineResult> {
    const prompt = `You are an expert educational curriculum designer. Analyze these documents and create a structured course outline.

Documents:
${documents.map(d => `Filename: ${d.filename}\nContent preview:\n${d.content.slice(0, 2000)}`).join('\n\n---\n\n')}

Create a logical course outline with chapters and lessons. Each lesson should be a focused concept (2-5 minutes of content).

Respond with valid JSON in this format:
{
  "chapters": [
    {
      "title": "Chapter title",
      "description": "Brief description",
      "lessons": [
        { "title": "Lesson title", "description": "What students will learn", "estimated_duration": 180 }
      ]
    }
  ]
}`

    return await this.callAI<CourseOutlineResult>(prompt)
  }

  async generateLessonScript(lesson: LessonRequest): Promise<LessonScript> {
    const prompt = `You are an expert educational content creator. Create an engaging video lesson script.

Course: ${lesson.courseTitle}
Lesson: ${lesson.title}
Description: ${lesson.description}
Source material: ${lesson.content.slice(0, 3000)}

Create a structured lesson script that:
1. Teaches the concept (NOT just reads the material)
2. Uses analogies and real-world examples
3. Includes visual scene descriptions
4. Has clear narration for each scene

Use animations: Flowchart, Timeline, Generic, NetworkHandshake, BinaryTree, Sorting, DataStructure

Respond with valid JSON matching the LessonScript type with fields: title, introduction, objectives, scenes (with id, type, narration, on_screen_text, animation_component, animation_props, duration_seconds), summary, key_concepts, real_world_examples, definitions.`

    return await this.callAI<LessonScript>(prompt)
  }

  async generateFlashcards(lesson: LessonRequest): Promise<FlashcardData[]> {
    const prompt = `Create educational flashcards for this lesson.

Lesson: ${lesson.title}
Content: ${lesson.content.slice(0, 2000)}

Generate 4-8 flashcards covering definitions, formulas, concepts, and key facts.

Respond with valid JSON array: [{"front": "question", "back": "answer", "card_type": "definition|formula|concept|comparison|fact"}]`

    return await this.callAI<FlashcardData[]>(prompt)
  }

  async generateQuiz(lesson: LessonRequest): Promise<QuizQuestion[]> {
    const prompt = `Create a short quiz for this lesson.

Lesson: ${lesson.title}
Content: ${lesson.content.slice(0, 2000)}

Generate 3-5 questions testing understanding (not memorization).

Respond with valid JSON array: [{"id": "q1", "type": "multiple_choice|true_false", "question": "...", "options": [...], "correct": 0, "explanation": "..."}]`

    return await this.callAI<QuizQuestion[]>(prompt)
  }

  async generateRevisionNotes(lesson: LessonRequest): Promise<RevisionNotesData> {
    const prompt = `Create concise revision notes for this lesson.

Lesson: ${lesson.title}
Content: ${lesson.content.slice(0, 2000)}

Respond with valid JSON: {"key_points": [], "definitions": [{"term": "", "definition": ""}], "formulas": [], "important_facts": [], "summary": ""}`

    return await this.callAI<RevisionNotesData>(prompt)
  }

  async answerQuestion(context: QAContext): Promise<QAResponse> {
    const prompt = `You are an educational AI assistant. Answer the student's question based on the course materials.

Course: ${context.courseTitle}
${context.lessonTitle ? `Current lesson: ${context.lessonTitle}` : ''}
Document content: ${context.documentContent.slice(0, 3000)}

Student question: ${context.question}

Provide a clear, educational answer. If the answer is in the documents, cite the source. Be honest if you're supplementing with general knowledge.

Respond with JSON: {"answer": "...", "sources": [{"filename": "...", "page": 1}], "fromDocument": true|false}`

    return await this.callAI<QAResponse>(prompt)
  }

  async generateAlternativeExplanation(lesson: LessonScript): Promise<string> {
    const prompt = `Explain "${lesson.title}" using a different analogy or approach than: ${lesson.real_world_examples.join(', ')}.

Make it simple, memorable, and use an everyday analogy. Keep it under 200 words.`

    const result = await this.callAI<{ explanation: string }>(prompt)
    return result.explanation
  }

  private async callAI<T>(prompt: string): Promise<T> {
    if (this.provider === 'openai') {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
          temperature: 0.7
        })
      })
      const data = await response.json()
      return JSON.parse(data.choices[0].message.content)
    } else {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' }
          })
        }
      )
      const data = await response.json()
      return JSON.parse(data.candidates[0].content.parts[0].text)
    }
  }
}

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// Factory function
export function createAIProvider(): AIProvider {
  const useMock = process.env.USE_MOCK_AI === 'true'
  const openaiKey = process.env.OPENAI_API_KEY
  const geminiKey = process.env.GEMINI_API_KEY
  const provider = process.env.AI_PROVIDER as 'openai' | 'gemini' || 'openai'

  if (useMock || (!openaiKey && !geminiKey)) {
    console.log('[AI] Using MOCK AI provider (demo mode)')
    return new MockAIProvider()
  }

  const apiKey = provider === 'gemini' ? geminiKey! : openaiKey!
  console.log(`[AI] Using ${provider.toUpperCase()} provider`)
  return new RealAIProvider(apiKey, provider)
}
