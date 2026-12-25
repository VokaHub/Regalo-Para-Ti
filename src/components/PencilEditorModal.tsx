import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { GIFT_BOXES } from '../shared/gifts';

interface PencilEditorModalProps {
  messages: Record<string, string>;
  onSaveMessage: (boxId: string, text: string) => Promise<void>;
  onDeleteMessage: (boxId: string) => Promise<void>;
  onClose: () => void;
}

export function PencilEditorModal({
  messages,
  onSaveMessage,
  onDeleteMessage,
  onClose,
}: PencilEditorModalProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const box of GIFT_BOXES) {
      initial[box.id] = messages[box.id] ?? '';
    }
    return initial;
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async (boxId: string) => {
    const text = (drafts[boxId] ?? '').trim();
    if (!text) return;
    setBusyId(boxId);
    setErrorMsg(null);
    try {
      await onSaveMessage(boxId, text);
    } catch {
      setErrorMsg('No se pudo guardar el mensaje. Intenta de nuevo.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (boxId: string) => {
    setBusyId(boxId);
    setErrorMsg(null);
    try {
      await onDeleteMessage(boxId);
      setDrafts((prev) => ({ ...prev, [boxId]: '' }));
    } catch {
      setErrorMsg('No se pudo eliminar el mensaje. Intenta de nuevo.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-neutral-900/20 sm:items-center sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Editar mensajes de las cajitas"
    >
      <div
        className="animate-sheet-enter flex max-h-[86dvh] w-full max-w-md flex-col rounded-t-3xl border border-neutral-200 bg-white shadow-[0_-12px_40px_-10px_rgba(0,0,0,0.12)] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
          <h2 className="font-editorial text-xl font-medium text-neutral-800">
            Mensajes para José Gabriel
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {errorMsg && (
          <p className="border-b border-neutral-100 bg-neutral-50 px-6 py-2.5 text-xs text-neutral-600">
            {errorMsg}
          </p>
        )}

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {GIFT_BOXES.map((box) => {
            const saved = messages[box.id] ?? '';
            const draft = drafts[box.id] ?? '';
            const trimmedDraft = draft.trim();
            const isBusy = busyId === box.id;
            const hasSaved = saved.length > 0;
            const isModified = trimmedDraft.length > 0 && trimmedDraft !== saved;

            return (
              <div
                key={box.id}
                className="border-b border-neutral-100 pb-5 last:border-b-0 last:pb-0"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-sm border border-neutral-300/60"
                      style={{ backgroundColor: box.boxColor }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-neutral-800">
                      {box.label}
                    </span>
                    <span className="text-xs text-neutral-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs text-neutral-500">
                      {box.sizeLabel}
                    </span>
                  </div>
                </div>

                <textarea
                  value={draft}
                  onChange={(e) =>
                    setDrafts((prev) => ({ ...prev, [box.id]: e.target.value }))
                  }
                  rows={3}
                  maxLength={2000}
                  placeholder="Escribe el mensaje para José Gabriel..."
                  className="w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50/60 px-3.5 py-2.5 text-sm leading-relaxed text-neutral-800 placeholder:text-neutral-400 focus:border-neutral-400 focus:bg-white focus:outline-none"
                />

                <div className="mt-2.5 flex items-center justify-end gap-2">
                  {hasSaved && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(box.id)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Eliminar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy || !isModified}
                    onClick={() => handleSave(box.id)}
                    className="min-h-[40px] rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-medium text-white transition-opacity hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    {isBusy ? 'Guardando...' : hasSaved ? 'Actualizar' : 'Guardar'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
