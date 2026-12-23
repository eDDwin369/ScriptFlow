'use client';

import type { CharacterItem } from '@scriptflow/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Users, X } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '@/lib/api';

interface CharacterManagerModalProps {
  open: boolean;
  projectId: string;
  onClose: () => void;
}

export function CharacterManagerModal({
  open,
  projectId,
  onClose,
}: CharacterManagerModalProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [description, setDescription] = useState('');
  const [characterArc, setCharacterArc] = useState('');

  const { data: characters = [], isLoading } = useQuery({
    queryKey: ['projects', projectId, 'characters'],
    queryFn: () =>
      apiRequest<CharacterItem[]>(`/projects/${projectId}/characters`),
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest<CharacterItem>(`/projects/${projectId}/characters`, {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          age: age.trim() || null,
          description: description.trim() || null,
          characterArc: characterArc.trim() || null,
        }),
      }),
    onSuccess: () => {
      setName('');
      setAge('');
      setDescription('');
      setCharacterArc('');
      queryClient.invalidateQueries({
        queryKey: ['projects', projectId, 'characters'],
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/characters/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['projects', projectId, 'characters'],
      });
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border border-zinc-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-zinc-700" />
            <h2 className="font-serif text-lg font-medium text-zinc-900">
              Character Manager
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            createMutation.mutate();
          }}
          className="grid gap-2.5 border-b border-zinc-100 bg-paper px-6 py-4 sm:grid-cols-2"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Character name (e.g., അർജുൻ)"
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 font-malayalam text-xs focus:border-zinc-900 focus:outline-none"
          />
          <input
            type="text"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="Age (e.g., 32)"
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs focus:border-zinc-900 focus:outline-none"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Character description..."
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs focus:border-zinc-900 focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={characterArc}
              onChange={(e) => setCharacterArc(e.target.value)}
              placeholder="Character arc..."
              className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs focus:border-zinc-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="inline-flex items-center gap-1 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </form>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {isLoading ? (
            <p className="text-xs text-zinc-500">Loading characters...</p>
          ) : characters.length === 0 ? (
            <p className="text-xs text-zinc-500">
              No saved character profiles yet. Add your cast above.
            </p>
          ) : (
            <div className="space-y-3">
              {characters.map((char) => (
                <div
                  key={char.id}
                  className="flex items-start justify-between rounded-lg border border-zinc-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-malayalam text-sm font-semibold text-zinc-900">
                        {char.name}
                      </h3>
                      {char.age && (
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] text-zinc-600">
                          Age {char.age}
                        </span>
                      )}
                    </div>
                    {char.description && (
                      <p className="mt-1 text-xs text-zinc-600">
                        {char.description}
                      </p>
                    )}
                    {char.characterArc && (
                      <p className="mt-1 text-[11px] text-zinc-500">
                        <span className="font-medium">Arc:</span>{' '}
                        {char.characterArc}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(char.id)}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
