import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from '@/components/ui/toaster'

export const metadata: Metadata = {
  title: 'Learnify — Stop Reading. Start Understanding.',
  description: 'Turn your textbooks, PDFs and lecture slides into animated video lessons, interactive quizzes and personalized flashcards.',
  keywords: 'AI learning, educational videos, flashcards, quiz, PDF to video, visual learning',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="font-sans antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  )
}
