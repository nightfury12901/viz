import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { BookOpen, FileText, Play, Brain, HelpCircle, Sparkles, Check, ArrowRight } from 'lucide-react'

export const instant = false

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-[#f8fafd] text-[#1f1f1f]">
      {/* Clean NotebookLM-style Navbar */}
      <nav className="sticky top-0 z-50 border-b border-[#e1e5ea] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1a73e8] text-white">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="text-lg font-medium tracking-tight text-[#1f1f1f]">Learnify</span>
          </Link>

          <div className="hidden items-center gap-7 md:flex">
            <Link href="#how-it-works" className="text-sm text-[#444746] hover:text-[#1f1f1f] transition-colors">How it works</Link>
            <Link href="#features" className="text-sm text-[#444746] hover:text-[#1f1f1f] transition-colors">Features</Link>
            <Link href="#pricing" className="text-sm text-[#444746] hover:text-[#1f1f1f] transition-colors">Pricing</Link>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/login" className="rounded-full px-4 py-2 text-sm font-medium text-[#444746] hover:bg-[#f0f4f9] transition-colors">
              Sign in
            </Link>
            <Link href="/register" className="rounded-full bg-[#1a73e8] px-5 py-2 text-sm font-medium text-white hover:bg-[#1557b0] transition-colors">
              Start Learning for Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-4 pt-16 pb-12 text-center sm:px-6 md:pt-24">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d2e3fc] bg-[#e8f0fe] px-4 py-1.5 text-xs font-medium text-[#1a73e8]">
            <Sparkles className="h-3.5 w-3.5" />
            Your personal AI visual classroom
          </div>

          <h1 className="text-4xl font-normal tracking-tight text-[#1f1f1f] sm:text-6xl">
            Stop Reading.{' '}
            <span className="font-medium text-[#1a73e8]">Start Understanding.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-[#5f6368] sm:text-lg leading-relaxed">
            Turn your textbooks, PDFs and lecture slides into animated video lessons, interactive quizzes and personalized flashcards. Your entire syllabus, explained visually.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-full bg-[#1a73e8] px-7 py-3.5 text-sm font-medium text-white hover:bg-[#1557b0] transition-colors">
              Start Learning for Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-full border border-[#e1e5ea] bg-white px-7 py-3.5 text-sm font-medium text-[#1f1f1f] hover:bg-[#f0f4f9] transition-colors">
              See How It Works
            </Link>
          </div>
        </div>

        {/* Authentic NotebookLM-style 3-Panel Product Preview */}
        <div className="mx-auto mt-14 max-w-5xl rounded-3xl border border-[#e1e5ea] bg-[#f0f4f9] p-3 sm:p-4 text-left">
          <div className="grid gap-3 md:grid-cols-12">
            {/* Sources Panel */}
            <div className="rounded-2xl border border-[#e1e5ea] bg-white p-4 md:col-span-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#1f1f1f]">Sources</span>
                <span className="rounded-full bg-[#f0f4f9] px-2 py-0.5 text-[10px] text-[#5f6368]">3 files</span>
              </div>
              {['Unit 1 Intro.pdf', 'Data Link.pptx', 'Network Layer.pdf'].map(name => (
                <div key={name} className="flex items-center gap-2.5 rounded-xl bg-[#f8fafd] px-3 py-2 text-xs text-[#1f1f1f]">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#1a73e8]" />
                  <span className="truncate">{name}</span>
                </div>
              ))}
            </div>

            {/* Center Chat & Explanation Panel */}
            <div className="rounded-2xl border border-[#e1e5ea] bg-white p-4 md:col-span-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#1f1f1f]">Computer Networks</span>
                  <span className="rounded-full bg-[#e6f4ea] px-2.5 py-0.5 text-[10px] font-medium text-[#137333]">Grounded</span>
                </div>
                <div className="rounded-2xl bg-[#f8fafd] border border-[#f0f4f9] p-3.5 text-xs leading-relaxed text-[#444746]">
                  <p className="font-medium text-[#1f1f1f] mb-1">TCP Three-Way Handshake</p>
                  Think of initiating a TCP connection like making a phone call: you say &ldquo;Hello?&rdquo; (SYN), they reply &ldquo;I hear you, ready!&rdquo; (SYN-ACK), and you confirm &ldquo;Great, let&apos;s talk&rdquo; (ACK).
                  <span className="ml-1 inline-block rounded-full bg-[#e8f0fe] px-2 py-0.5 text-[10px] text-[#1a73e8]">Unit 1 Intro.pdf · p.14</span>
                </div>
              </div>
              <div className="rounded-full border border-[#e1e5ea] bg-[#f8fafd] px-4 py-2 text-xs text-[#80868b]">
                Ask anything about your 3 sources…
              </div>
            </div>

            {/* Right Studio Panel */}
            <div className="rounded-2xl border border-[#e1e5ea] bg-white p-4 md:col-span-4 space-y-3">
              <span className="text-xs font-medium text-[#1f1f1f] block">Studio</span>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#e8f0fe]/60 p-2.5">
                  <Play className="h-3.5 w-3.5 text-[#1a73e8] mb-1" />
                  <p className="text-[11px] font-medium text-[#1f1f1f]">Video Lessons</p>
                  <p className="text-[10px] text-[#5f6368]">12 animated</p>
                </div>
                <div className="rounded-xl bg-[#fef7e0]/70 p-2.5">
                  <Brain className="h-3.5 w-3.5 text-[#b06000] mb-1" />
                  <p className="text-[11px] font-medium text-[#1f1f1f]">Flashcards</p>
                  <p className="text-[10px] text-[#5f6368]">24 cards</p>
                </div>
                <div className="rounded-xl bg-[#e6f4ea]/70 p-2.5">
                  <HelpCircle className="h-3.5 w-3.5 text-[#137333] mb-1" />
                  <p className="text-[11px] font-medium text-[#1f1f1f]">Optional Quiz</p>
                  <p className="text-[10px] text-[#5f6368]">Always skippable</p>
                </div>
                <div className="rounded-xl bg-[#f3e8fd]/70 p-2.5">
                  <BookOpen className="h-3.5 w-3.5 text-[#7627bb] mb-1" />
                  <p className="text-[11px] font-medium text-[#1f1f1f]">Study Guide</p>
                  <p className="text-[10px] text-[#5f6368]">Key formulas</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-normal text-[#1f1f1f]">Simple from start to finish</h2>
          <p className="mt-2 text-sm text-[#5f6368]">Four clean steps to turn dense syllabi into clear visual understanding</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <div key={step.title} className="rounded-2xl border border-[#e1e5ea] bg-white p-5">
              <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#e8f0fe] text-xs font-semibold text-[#1a73e8]">
                {i + 1}
              </div>
              <h3 className="text-sm font-medium text-[#1f1f1f]">{step.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5f6368]">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-normal text-[#1f1f1f]">Everything inside one calm workspace</h2>
          <p className="mt-2 text-sm text-[#5f6368]">Designed so anyone can focus on learning instead of fighting menus</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(f => (
            <div key={f.title} className="rounded-2xl border border-[#e1e5ea] bg-white p-6">
              <div className="mb-3 text-2xl">{f.icon}</div>
              <h3 className="text-base font-medium text-[#1f1f1f]">{f.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5f6368]">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-normal text-[#1f1f1f]">Simple pricing</h2>
          <p className="mt-2 text-sm text-[#5f6368]">Start for free. Upgrade when you need more notebooks.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {plans.map(plan => (
            <div
              key={plan.name}
              className={`flex flex-col rounded-2xl border p-6 bg-white ${
                plan.featured ? 'border-[#1a73e8] ring-1 ring-[#1a73e8]' : 'border-[#e1e5ea]'
              }`}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-base font-medium text-[#1f1f1f]">{plan.name}</h3>
                {plan.featured && (
                  <span className="rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-[11px] font-medium text-[#1a73e8]">
                    Popular
                  </span>
                )}
              </div>
              <div className="mb-4">
                <span className="text-3xl font-medium text-[#1f1f1f]">{plan.price}</span>
                {plan.price !== 'Free' && <span className="text-xs text-[#5f6368]">/month</span>}
              </div>
              <ul className="mb-6 flex-1 space-y-2.5">
                {plan.features.map(feat => (
                  <li key={feat} className="flex items-center gap-2 text-xs text-[#444746]">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#1a73e8]" />
                    {feat}
                  </li>
                ))}
              </ul>
              <Link
                href="/register"
                className={`block w-full rounded-full py-2.5 text-center text-xs font-medium transition-colors ${
                  plan.featured
                    ? 'bg-[#1a73e8] text-white hover:bg-[#1557b0]'
                    : 'border border-[#e1e5ea] text-[#1f1f1f] hover:bg-[#f0f4f9]'
                }`}>
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#e1e5ea] bg-white py-10 px-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#1a73e8] text-white">
              <BookOpen className="h-3.5 w-3.5" />
            </div>
            <span className="text-sm font-medium text-[#1f1f1f]">Learnify</span>
          </div>
          <p className="text-xs text-[#5f6368]">Stop Reading. Start Understanding.</p>
          <div className="flex items-center gap-5 text-xs text-[#5f6368]">
            <Link href="/privacy" className="hover:text-[#1f1f1f]">Privacy</Link>
            <Link href="/terms" className="hover:text-[#1f1f1f]">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

const steps = [
  { title: 'Add your sources', description: 'Drop PDFs, PowerPoints, Word docs, or EPUB textbooks into a notebook.' },
  { title: 'Approve the outline', description: 'Review the detected chapters and concepts, rename or remove anything you want.' },
  { title: 'Watch visual lessons', description: 'Learn with step-by-step diagrams, analogies, and explanations.' },
  { title: 'Revise effortlessly', description: 'Use optional quizzes, spaced-repetition flashcards, and source-grounded chat.' },
]

const features = [
  { icon: '🎬', title: 'Visual Concept Lessons', description: 'Animated explanations and real-world analogies instead of reading walls of text.' },
  { icon: '📚', title: 'Multi-Source Notebooks', description: 'Combine lecture slides, textbook chapters, and notes in one clean workspace.' },
  { icon: '💬', title: 'Source-Grounded Chat', description: 'Ask questions and get clear answers linked back to your uploaded materials.' },
  { icon: '🧠', title: 'Auto Flashcards', description: 'Tap-to-flip flashcards with spaced repetition built directly from each lesson.' },
  { icon: '❓', title: 'Always-Optional Quizzes', description: 'Check your understanding with conceptual questions — or skip anytime.' },
  { icon: '📋', title: 'Concise Study Guides', description: 'Key definitions, formulas, and takeaways organized automatically.' },
]

const plans = [
  {
    name: 'Free',
    price: 'Free',
    features: ['2 notebooks', '20 lessons per month', 'Flashcards & quizzes', 'Source-grounded AI chat'],
    cta: 'Get started free',
    featured: false,
  },
  {
    name: 'Student',
    price: '$9',
    features: ['10 notebooks', '100 lessons per month', 'Spaced repetition', 'Unlimited AI doubts', 'Study guides'],
    cta: 'Start free trial',
    featured: true,
  },
  {
    name: 'Pro',
    price: '$19',
    features: ['Unlimited notebooks', 'Unlimited lessons', 'Priority generation', 'Custom voices & export'],
    cta: 'Go Pro',
    featured: false,
  },
]
