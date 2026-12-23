import Link from 'next/link';
import { ApiWarmup } from '@/components/api-warmup';
import {
  ArrowRight,
  BookOpen,
  Check,
  Cloud,
  FileText,
  Film,
  History,
  Keyboard,
  Languages,
} from 'lucide-react';

const features = [
  {
    icon: Languages,
    title: 'Malayalam-First Unicode',
    description:
      'Built for native Malayalam Unicode, conjuncts, chillus, and seamless Malayalam-English mixed dialogue.',
  },
  {
    icon: Keyboard,
    title: 'Automatic Formatting',
    description:
      'Press Enter to transition naturally from Scene Heading to Action, Character, Dialogue, and Parentheticals.',
  },
  {
    icon: Film,
    title: 'Scene & Character Bible',
    description:
      'Navigate hundreds of pages effortlessly with live scene outlines and project-wide character tracking.',
  },
  {
    icon: Cloud,
    title: 'Reliable Cloud Autosave',
    description:
      'Instant IndexedDB local persistence paired with revision-safe cloud sync so no keystroke is ever lost.',
  },
  {
    icon: History,
    title: 'Immutable Version History',
    description:
      'Capture milestones and restore earlier drafts without overwriting your current writing.',
  },
  {
    icon: FileText,
    title: 'Studio-Grade A4 PDF Export',
    description:
      'Crisp Malayalam text shaping, page numbers, and clean page breaks that keep dialogue intact.',
  },
];

const faqs = [
  {
    q: 'Does ScriptFlow support Malayalam-English mixed writing?',
    a: 'Yes. You can write sluglines in English or Malayalam and mix both languages naturally within dialogue and action blocks.',
  },
  {
    q: 'Will my Malayalam IME input be interrupted by formatting?',
    a: 'No. ScriptFlow respects browser IME composition events and never transforms text while a character cluster is being composed.',
  },
  {
    q: 'What happens if I lose internet connectivity while writing?',
    a: 'Every edit is saved immediately to local IndexedDB and queued for cloud sync with conflict protection when you reconnect.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <ApiWarmup />
      {/* Header */}
      <header className="border-b border-zinc-200/80 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-sm font-semibold text-white">
              SF
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight">
              ScriptFlow
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-zinc-600 md:flex">
            <a href="#features" className="hover:text-zinc-900">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-zinc-900">
              How it works
            </a>
            <a href="#pricing" className="hover:text-zinc-900">
              Pricing
            </a>
            <a href="#faq" className="hover:text-zinc-900">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-md px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Start Writing
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-20 md:pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-xs font-medium text-zinc-600">
            <BookOpen className="h-3.5 w-3.5" />
            Built for Malayalam Cinema &amp; Storytellers
          </div>
          <h1 className="font-serif text-4xl font-medium tracking-tight text-zinc-900 sm:text-6xl">
            Your Stories Deserve a Better Screenplay.
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-zinc-600">
            A professional screenplay-writing workspace built for Malayalam storytellers.
            Write with structured screenplay formatting, effortless Malayalam Unicode,
            cloud autosave, and studio-ready PDF exports.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-6 py-3 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Start Writing
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-md border border-zinc-300 bg-white px-6 py-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Explore Features
            </a>
          </div>
        </div>

        {/* Editor Preview */}
        <div className="mx-auto mt-16 max-w-4xl overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50/70 px-4 py-2.5 text-xs text-zinc-500">
            <div className="flex items-center gap-2">
              <span className="font-medium text-zinc-800">കടൽത്തീരം (Kadaltheeram)</span>
              <span>•</span>
              <span>Malayalam Film Screenplay</span>
            </div>
            <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
              Saved
            </span>
          </div>
          <div className="px-8 py-10 font-malayalam text-sm leading-relaxed text-zinc-800 sm:px-16">
            <p className="font-semibold uppercase tracking-wide text-zinc-900">
              പുറം. കൊച്ചി ബീച്ച് - രാത്രി
            </p>
            <p className="mt-4 text-zinc-700">
              കടൽത്തീരത്ത് ഒരു പഴയ കാർ വന്ന് നിൽക്കുന്നു. തിരമാലകളുടെ ശബ്ദം മാത്രം.
            </p>
            <p className="mt-6 text-center font-semibold text-zinc-900">
              അർജുൻ
            </p>
            <p className="mx-auto mt-0.5 max-w-xs text-center text-xs italic text-zinc-500">
              (ശബ്ദം താഴ്ത്തി)
            </p>
            <p className="mx-auto mt-1 max-w-md text-center text-zinc-800">
              നീ എന്തിനാണ് ഇത്ര രാത്രി ഇവിടെ വന്നത്?
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-zinc-200 bg-white py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl font-medium tracking-tight">
              Crafted for screenwriting, not generic word processing.
            </h2>
            <p className="mt-3 text-zinc-600">
              Every detail—from Malayalam conjunct rendering to scene navigation—is
              engineered to keep you in flow.
            </p>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-lg border border-zinc-200 bg-paper p-6"
                >
                  <Icon className="h-5 w-5 text-zinc-800" />
                  <h3 className="mt-4 font-medium text-zinc-900">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-t border-zinc-200 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-serif text-3xl font-medium tracking-tight">
            From first scene to shooting script
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Create your project',
                body: 'Choose Malayalam, English, or bilingual mode with our Malayalam Film Screenplay template.',
              },
              {
                step: '02',
                title: 'Write without friction',
                body: 'Focus on story while ScriptFlow formats scene headings, characters, and dialogue automatically.',
              },
              {
                step: '03',
                title: 'Export & share',
                body: 'Generate crisp A4 PDFs with accurate Malayalam typography ready for cast and crew.',
              },
            ].map((item) => (
              <div key={item.step} className="border-t border-zinc-300 pt-6">
                <span className="text-xs font-semibold tracking-widest text-zinc-400">
                  {item.step}
                </span>
                <h3 className="mt-2 font-medium text-zinc-900">{item.title}</h3>
                <p className="mt-2 text-sm text-zinc-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-zinc-200 bg-white py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="text-center">
            <h2 className="font-serif text-3xl font-medium tracking-tight">
              Simple, transparent pricing
            </h2>
            <p className="mt-3 text-zinc-600">
              Start writing for free. Upgrade when your slate grows.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            <div className="rounded-xl border border-zinc-200 bg-paper p-8">
              <h3 className="text-lg font-medium">Free</h3>
              <p className="mt-1 text-sm text-zinc-600">For aspiring &amp; solo writers</p>
              <p className="mt-6 font-serif text-4xl font-medium">₹0</p>
              <ul className="mt-6 space-y-3 text-sm text-zinc-700">
                {[
                  'Up to 2 active projects',
                  'Malayalam & bilingual screenplay editor',
                  'Cloud autosave & offline recovery',
                  'Basic A4 PDF export',
                  '30-day version history',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-zinc-900" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href="/register"
                className="mt-8 block w-full rounded-md border border-zinc-300 bg-white py-2.5 text-center text-sm font-medium text-zinc-900 hover:bg-zinc-50"
              >
                Get started free
              </Link>
            </div>

            <div className="rounded-xl border border-zinc-900 bg-zinc-900 p-8 text-white">
              <h3 className="text-lg font-medium">Pro</h3>
              <p className="mt-1 text-sm text-zinc-300">
                For working screenwriters &amp; filmmakers
              </p>
              <p className="mt-6 font-serif text-4xl font-medium">
                ₹149 <span className="text-base font-normal text-zinc-300">/ month</span>
              </p>
              <p className="mt-1 text-xs text-zinc-400">Or ₹1,499/year</p>
              <ul className="mt-6 space-y-3 text-sm text-zinc-200">
                {[
                  'Unlimited active projects',
                  'Unlimited version history',
                  'Advanced PDF & DOCX export',
                  'Custom screenplay templates',
                  'Priority support',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-white" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                href="/register"
                className="mt-8 block w-full rounded-md bg-white py-2.5 text-center text-sm font-medium text-zinc-900 hover:bg-zinc-100"
              >
                Start with Pro
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-zinc-200 py-20">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="font-serif text-3xl font-medium tracking-tight">
            Frequently asked questions
          </h2>
          <div className="mt-8 divide-y divide-zinc-200">
            {faqs.map((item) => (
              <div key={item.q} className="py-5">
                <h3 className="font-medium text-zinc-900">{item.q}</h3>
                <p className="mt-2 text-sm text-zinc-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-zinc-500 sm:flex-row">
          <span className="font-serif font-medium text-zinc-800">ScriptFlow</span>
          <span>Built for Malayalam screenwriters.</span>
        </div>
      </footer>
    </div>
  );
}
