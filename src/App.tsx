import { useCallback, useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import { ChristmasScene } from './components/ChristmasScene';
import { LetterModal } from './components/LetterModal';
import { PencilEditorModal } from './components/PencilEditorModal';

const LOCAL_STORAGE_KEY = 'carol_gift_messages_v1';

function readLocalMessages(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

function writeLocalMessages(messages: Record<string, string>): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Ignore storage write errors
  }
}

export default function App() {
  const [messages, setMessages] = useState<Record<string, string>>(() => readLocalMessages());
  const [activeGiftId, setActiveGiftId] = useState<string | null>(null);
  const [showLetterId, setShowLetterId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const openTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/gifts', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { messages?: Record<string, string> } | null) => {
        if (cancelled || !data || !data.messages) return;
        setMessages(data.messages);
        writeLocalMessages(data.messages);
      })
      .catch(() => {
        // Keep cached messages if offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const handleSelectGift = useCallback((giftId: string) => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
    }
    setActiveGiftId(giftId);
    openTimerRef.current = window.setTimeout(() => {
      setShowLetterId(giftId);
      openTimerRef.current = null;
    }, 360);
  }, []);

  const handleCloseLetter = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    setShowLetterId(null);
    setActiveGiftId(null);
  }, []);

  const handleSaveMessage = useCallback(async (boxId: string, text: string) => {
    const res = await fetch(`/api/gifts/${encodeURIComponent(boxId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text }),
    });
    if (!res.ok) {
      throw new Error('Save failed');
    }
    const data = (await res.json()) as { messages: Record<string, string> };
    setMessages(data.messages);
    writeLocalMessages(data.messages);
  }, []);

  const handleDeleteMessage = useCallback(async (boxId: string) => {
    const res = await fetch(`/api/gifts/${encodeURIComponent(boxId)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      throw new Error('Delete failed');
    }
    const data = (await res.json()) as { messages: Record<string, string> };
    setMessages(data.messages);
    writeLocalMessages(data.messages);
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-white select-none">
      {/* Top minimalist greeting */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-10 flex flex-col items-center px-6 pt-[max(1.5rem,env(safe-area-inset-top))] text-center">
        <p className="font-editorial text-base italic tracking-wide text-neutral-500 sm:text-lg">
          Con mucho amor
        </p>
        <h1 className="font-editorial mt-0.5 text-3xl font-medium tracking-tight text-neutral-800 sm:text-4xl">
          Feliz Navidad
        </h1>
      </header>

      {/* Fullscreen interactive 3D low-poly scene */}
      <div className="h-full w-full">
        <ChristmasScene activeGiftId={activeGiftId} onSelectGift={handleSelectGift} />
      </div>

      {/* Discreet translucent pencil trigger in bottom-right corner */}
      <button
        type="button"
        onClick={() => setEditorOpen(true)}
        aria-label="Editar mensajes"
        className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] z-20 flex min-h-[44px] min-w-[44px] items-center justify-center text-neutral-500 opacity-20 transition-opacity duration-200 hover:opacity-55 active:opacity-75 focus-visible:opacity-75 focus-visible:outline-none"
      >
        <Pencil className="h-4 w-4" strokeWidth={1.6} />
      </button>

      {/* Letter modal shown after box lid opening animation */}
      {showLetterId && (
        <LetterModal
          message={messages[showLetterId] ?? null}
          onClose={handleCloseLetter}
        />
      )}

      {/* Pencil editor modal for writing and deleting box messages */}
      {editorOpen && (
        <PencilEditorModal
          messages={messages}
          onSaveMessage={handleSaveMessage}
          onDeleteMessage={handleDeleteMessage}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </main>
  );
}
