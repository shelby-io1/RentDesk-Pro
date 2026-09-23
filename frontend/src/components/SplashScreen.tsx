import React, { useEffect, useRef, useState } from 'react';
import { SkylineMark } from './Shell';

interface SplashScreenProps {
  onFinish: () => void;
  duration?: number;
}

const FADE_OUT_MS = 900;

export function SplashScreen({ onFinish, duration = 2200 }: SplashScreenProps) {
  const [isFadingOut, setIsFadingOut] = useState(false);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, Math.max(0, duration - FADE_OUT_MS));

    const finishTimer = setTimeout(() => {
      onFinishRef.current();
    }, duration);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [duration]);

  const animClass = isFadingOut ? 'animate-splash-out pointer-events-none' : 'animate-splash-in';

  return (
    <div
      className={`fixed inset-0 z-[99999] flex items-center justify-center bg-surface text-on-surface select-none overflow-hidden ${animClass}`}
    >
      {/* Hanging / Floating Building Skyline Logo (No Blue Boxes or Background Glows) */}
      <div className="animate-floating-building text-primary drop-shadow-lg">
        <SkylineMark size={160} />
      </div>
    </div>
  );
}
