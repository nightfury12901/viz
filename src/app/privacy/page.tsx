import Link from 'next/link'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="border-b border-gray-100 px-6 py-4">
        <Link href="/" className="inline-flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600">
            <span className="text-xs font-bold text-white">L</span>
          </div>
          <span className="font-semibold text-gray-900">Learnify</span>
        </Link>
      </nav>
      <div className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="mb-8 text-4xl font-bold text-gray-900">Privacy Policy</h1>
        <div className="prose prose-gray max-w-none space-y-6 text-gray-700">
          <p className="text-gray-500 text-sm">Last updated: {new Date().toLocaleDateString()}</p>
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Information We Collect</h2>
            <p>We collect information you provide when creating an account (name, email) and the study materials you upload. Uploaded documents are stored securely and are only accessible by your account.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">2. How We Use Your Information</h2>
            <p>We use your information to provide the Learnify service, generate educational content from your materials, and improve our AI models. We do not sell your personal information or use your documents to train AI models without your consent.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Document Security</h2>
            <p>All uploaded documents are encrypted at rest and in transit. Documents are stored in isolated user-specific storage and are not accessible by other users or used for any purpose other than generating your course content.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Contact</h2>
            <p>For privacy concerns, contact us at privacy@learnify.app</p>
          </section>
        </div>
      </div>
    </div>
  )
}
