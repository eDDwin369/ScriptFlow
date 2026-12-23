'use client';

import type { ScriptDetail } from '@scriptflow/shared-types';
import { useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ExportModal } from '@/components/editor/export-modal';
import { ScreenplayEditor } from '@/components/editor/screenplay-editor';
import { apiRequest, ApiClientError } from '@/lib/api';

export default function ScriptEditorPage() {
  const params = useParams<{ id: string; scriptId: string }>();
  const router = useRouter();
  const [exportOpen, setExportOpen] = useState(false);

  const {
    data: script,
    error,
    isLoading,
  } = useQuery({
    queryKey: ['scripts', params.scriptId],
    queryFn: () => apiRequest<ScriptDetail>(`/scripts/${params.scriptId}`),
    retry: false,
  });

  useEffect(() => {
    if (error instanceof ApiClientError && error.statusCode === 401) {
      router.replace('/login');
    }
  }, [error, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-zinc-500">
        Opening screenplay...
      </div>
    );
  }

  if (!script) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-zinc-600">
        Script not found or you do not have access.
      </div>
    );
  }

  return (
    <>
      <ScreenplayEditor
        script={script}
        onOpenExport={() => setExportOpen(true)}
      />
      <ExportModal
        open={exportOpen}
        scriptId={script.id}
        onClose={() => setExportOpen(false)}
      />
    </>
  );
}
