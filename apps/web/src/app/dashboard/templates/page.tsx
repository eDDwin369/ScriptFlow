export default function TemplatesPage() {
  const templates = [
    {
      id: 'malayalam-film-v1',
      name: 'Malayalam Film Screenplay',
      description:
        'Tuned for Malayalam Unicode glyph width, line density, and bilingual dialogue.',
      badge: 'Default',
    },
    {
      id: 'standard-feature-v1',
      name: 'Standard Feature Screenplay',
      description:
        'Classic international feature film layout for English or mixed scripts.',
      badge: 'Standard',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium text-zinc-900">Templates</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Screenplay formatting presets available for new projects.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="rounded-xl border border-zinc-200 bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-medium text-zinc-900">{tpl.name}</h2>
              <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                {tpl.badge}
              </span>
            </div>
            <p className="mt-2 text-sm text-zinc-600">{tpl.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
