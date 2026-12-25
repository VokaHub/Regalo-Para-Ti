import { useCallback, useEffect, useRef, useState } from 'react';
import { ChristmasScene } from './components/ChristmasScene';
import { LetterModal } from './components/LetterModal';
import { GIFT_MESSAGES } from './shared/gifts';

export default function App() {
  const [activeGiftId, setActiveGiftId] = useState<string | null>(null);
  const [showLetterId, setShowLetterId] = useState<string | null>(null);
  const openTimerRef = useRef<number | null>(null);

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

      {/* Letter modal shown after box lid opening animation */}
      {showLetterId && (
        <LetterModal
          message={GIFT_MESSAGES[showLetterId] ?? null}
          onClose={handleCloseLetter}
        />
      )}
    </main>
  );
}
