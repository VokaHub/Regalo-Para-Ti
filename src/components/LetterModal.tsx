import { X } from 'lucide-react';

interface LetterModalProps {
  message: string | null;
  onClose: () => void;
}

export function LetterModal({ message, onClose }: LetterModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-neutral-900/20 px-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Mensaje para José Gabriel"
    >
      <div
        className="animate-card-enter relative w-full max-w-sm rounded-2xl border border-neutral-200/80 bg-[#FCFBF8] px-7 pb-8 pt-7 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.14)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-3 top-3 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 focus-visible:outline-2 focus-visible:outline-neutral-400"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <p className="font-editorial text-lg italic tracking-wide text-neutral-500">
          Para José Gabriel
        </p>

        <div className="mt-4 h-px w-10 bg-neutral-200" />

        {message ? (
          <p className="mt-5 max-h-[52dvh] overflow-y-auto whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-700">
            {message}
          </p>
        ) : (
          <p className="mt-5 text-sm italic text-neutral-400">
            Esta cajita aún no tiene un mensaje guardado.
          </p>
        )}

        <p className="font-editorial mt-6 text-right text-base italic text-neutral-500">
          — Carol
        </p>
      </div>
    </div>
  );
}
