"use client";

import { useEffect, useState } from "react";

interface UseDebouncedValueParams<T> {
  value: T;
  delayMs: number;
}

export const useDebouncedValue = <T>({
  value,
  delayMs,
}: UseDebouncedValueParams<T>): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
};
