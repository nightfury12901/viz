import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 z-50 w-full border-b border-gray-100 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
              <span className="text-sm font-bold text-white">L</span>
            </div>
            <span className="text-lg font-semibold text-gray-900">Learnify</span>
          </Link>
          <div className="hidden items-center gap-8 md:flex">
            <Link href="#features" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Features</Link>
            <Link href="#how-it-works" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">How it works</Link>
            <Link href="#pricing" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Pricing</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">Sign in</Link>
            <Link href="/register" className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors">
              Start for free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative flex min-h-screen flex-col items-center justify-center px-6 pt-20 text-center">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-violet-50/50 via-white to-white" />
        <div className="absolute inset-0 -z-10 opacity-30"
          style={{ backgroundImage: 'radial-gradient(circle at 50% 20%, rgba(139, 92, 246, 0.15) 0%, transparent 60%)' }} />

        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-4 py-1.5 text-sm text-violet-700">
          <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
          AI-Powered Visual Learning — Now Available
        </div>

        <h1 className="mb-6 max-w-4xl text-5xl font-bold tracking-tight text-gray-900 md:text-7xl">
          Stop Reading.{' '}
          <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
            Start Understanding.
          </span>
        </h1>

        <p className="mb-10 max-w-2xl text-lg text-gray-500 md:text-xl">
          Turn your textbooks, PDFs and lecture slides into animated video lessons, interactive quizzes and personalized flashcards.
          Your entire syllabus, explained visually.
        </p>

        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Link href="/register"
            className="rounded-xl bg-violet-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-violet-200 hover:bg-violet-700 transition-all hover:shadow-violet-300 hover:-translate-y-0.5">
            Start Learning for Free
          </Link>
          <Link href="#how-it-works"
            className="flex items-center gap-2 rounded-xl border border-gray-200 px-8 py-4 text-base font-medium text-gray-700 hover:border-gray-300 hover:bg-gray-50 transition-all">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            See How It Works
          </Link>
        </div>

        {/* Social proof */}
        <p className="mt-8 text-sm text-gray-400">
          Trusted by students at top universities worldwide
        </p>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-bold text-gray-900">Your personal AI classroom</h2>
            <p className="text-lg text-gray-500">Everything you need to master your syllabus</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${feature.iconBg}`}>
                  <span className="text-xl">{feature.icon}</span>
                </div>
                <h3 className="mb-2 text-lg font-semibold text-gray-900">{feature.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-gray-50 py-24 px-6">
        <div className="mx-auto max-w-4xl">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-bold text-gray-900">From upload to understanding</h2>
            <p className="text-lg text-gray-500">Four simple steps to transform any study material</p>
          </div>
          <div className="space-y-8">
            {steps.map((step, i) => (
              <div key={step.title} className="flex gap-6">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white">
                  {i + 1}
                </div>
                <div className="pt-1.5">
                  <h3 className="mb-1 text-lg font-semibold text-gray-900">{step.title}</h3>
                  <p className="text-gray-500">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6">
        <div className="mx-auto max-w-5xl">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-bold text-gray-900">Simple, transparent pricing</h2>
            <p className="text-lg text-gray-500">Start for free. Upgrade when you need more.</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {plans.map((plan) => (
              <div key={plan.name}
                className={`rounded-2xl border p-8 ${plan.featured ? 'border-violet-200 bg-violet-50 shadow-lg shadow-violet-100' : 'border-gray-100 bg-white'}`}>
                {plan.featured && (
                  <div className="mb-4 inline-block rounded-full bg-violet-600 px-3 py-1 text-xs font-medium text-white">Most Popular</div>
                )}
                <h3 className="mb-2 text-xl font-semibold text-gray-900">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                  {plan.price !== 'Free' && <span className="text-gray-500">/month</span>}
                </div>
                <p className="mb-6 text-sm text-gray-500">{plan.description}</p>
                <ul className="mb-8 space-y-3">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-sm text-gray-700">
                      <svg className="h-4 w-4 shrink-0 text-violet-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href="/register"
                  className={`block w-full rounded-xl py-3 text-center text-sm font-semibold transition-colors ${
                    plan.featured
                      ? 'bg-violet-600 text-white hover:bg-violet-700'
                      : 'border border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}>
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-gray-50 py-24 px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-12 text-center text-4xl font-bold text-gray-900">Frequently asked questions</h2>
          <div className="space-y-6">
            {faqs.map((faq) => (
              <details key={faq.q} className="group rounded-2xl border border-gray-100 bg-white p-6">
                <summary className="cursor-pointer text-base font-medium text-gray-900 list-none flex items-center justify-between">
                  {faq.q}
                  <svg className="h-5 w-5 text-gray-400 group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </summary>
                <p className="mt-3 text-sm text-gray-500 leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="mb-4 text-4xl font-bold text-gray-900">Ready to learn differently?</h2>
          <p className="mb-8 text-lg text-gray-500">Join thousands of students who study smarter with Learnify.</p>
          <Link href="/register"
            className="inline-block rounded-xl bg-violet-600 px-10 py-4 text-base font-semibold text-white shadow-lg shadow-violet-200 hover:bg-violet-700 transition-all">
            Get Started Free
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-12 px-6">
        <div className="mx-auto max-w-7xl flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-violet-600">
              <span className="text-xs font-bold text-white">L</span>
            </div>
            <span className="font-semibold text-gray-900">Learnify</span>
          </div>
          <p className="text-sm text-gray-400">© 2024 Learnify. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="text-sm text-gray-400 hover:text-gray-600">Privacy</Link>
            <Link href="/terms" className="text-sm text-gray-400 hover:text-gray-600">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

const features = [
  { icon: '🎬', iconBg: 'bg-violet-50', title: 'Animated Video Lessons', description: 'Every concept gets a custom animated explanation with real-world analogies, not just text narration.' },
  { icon: '🧠', iconBg: 'bg-blue-50', title: 'Smart Document Understanding', description: 'Upload PDFs, PPTs, DOCX files and our AI identifies chapters, concepts, and learning sequences automatically.' },
  { icon: '📝', iconBg: 'bg-green-50', title: 'AI Flashcards', description: 'Automatically generated flashcards with spaced repetition ensure you remember everything.' },
  { icon: '❓', iconBg: 'bg-orange-50', title: 'Optional Quizzes', description: 'Test your understanding with concept-based quizzes. Always skippable — learn at your own pace.' },
  { icon: '💬', iconBg: 'bg-pink-50', title: 'AI Doubt Solver', description: 'Ask any question about your uploaded materials and get answers grounded in your documents.' },
  { icon: '📋', iconBg: 'bg-yellow-50', title: 'Smart Revision Notes', description: 'Auto-generated concise notes with key formulas, definitions and exam points, exportable as PDF.' },
]

const steps = [
  { title: 'Upload your study materials', description: 'Drag and drop your PDFs, PPTs, DOCX files, or EPUBs. Support for multiple files in a single course.' },
  { title: 'AI understands your content', description: 'Our AI reads and understands every page, identifies concepts, chapters, diagrams and creates a structured learning path.' },
  { title: 'Review and approve the outline', description: 'See the auto-generated course outline. Add, remove, or reorder topics before generation begins.' },
  { title: 'Watch, quiz, and master', description: 'Stream animated lessons as they generate, review flashcards, solve doubts, and track your progress.' },
]

const plans = [
  {
    name: 'Free',
    price: 'Free',
    description: 'Perfect for getting started',
    features: ['2 courses', '20 lessons per month', 'Basic flashcards', 'AI doubt solver (10/day)', 'PDF export'],
    cta: 'Get started free',
    featured: false
  },
  {
    name: 'Student',
    price: '$9',
    description: 'Everything you need for a semester',
    features: ['10 courses', '100 lessons per month', 'Advanced flashcards + spaced repetition', 'Unlimited AI doubts', 'Revision notes', 'Priority generation'],
    cta: 'Start free trial',
    featured: true
  },
  {
    name: 'Pro',
    price: '$19',
    description: 'For serious learners',
    features: ['Unlimited courses', 'Unlimited lessons', 'All features', 'Custom voice selection', 'Multilingual support', 'API access'],
    cta: 'Go pro',
    featured: false
  }
]

const faqs = [
  { q: 'What file formats are supported?', a: 'Learnify supports PDF, PowerPoint (PPT/PPTX), Word documents (DOCX), and EPUB files. You can upload multiple files for a single course.' },
  { q: 'How is this different from an AI summarizer?', a: 'We don\'t summarize — we teach. Learnify generates animated video lessons that explain concepts visually, with real-world analogies, step-by-step demonstrations, and interactive quizzes. It\'s a complete learning experience, not just extracted text.' },
  { q: 'How long does it take to generate a course?', a: 'Processing depends on document size and number of lessons. Typically, the first lesson is ready within 2-3 minutes. You can start watching completed lessons while others are still generating.' },
  { q: 'Are my documents kept private?', a: 'Yes. Your uploaded documents are stored securely with encryption and are only accessible by your account. We never use your documents to train AI models.' },
  { q: 'Can I use this without an API key?', a: 'Yes! Learnify includes a demo mode so you can explore the platform interface without any API credentials. Connect your preferred AI provider when you\'re ready.' },
]
