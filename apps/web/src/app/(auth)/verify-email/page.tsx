import Link from 'next/link';

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <Link href="/" className="font-serif text-xl font-semibold text-zinc-900">
          ScriptFlow
        </Link>
        <h1 className="mt-6 font-serif text-2xl font-medium text-zinc-900">
          Verify your email
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Check your inbox for a verification link from ScriptFlow, or continue
          directly to your writing workspace.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
