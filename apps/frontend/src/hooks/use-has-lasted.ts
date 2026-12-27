"use client";

import { useEffect, useState } from "react";

interface UseHasLastedInput {
  readonly isActive: boolean;
  readonly ms: number;
}

export const useHasLasted = ({ isActive, ms }: UseHasLastedInput): boolean => {
  const [hasLasted, setHasLasted] = useState(false);

  useEffect(() => {
    if (!isActive) {
      return;
    }
    const timer = setTimeout(() => setHasLasted(true), ms);
    return () => {
      clearTimeout(timer);
      setHasLasted(false);
    };
  }, [isActive, ms]);

  return isActive && hasLasted;
};
