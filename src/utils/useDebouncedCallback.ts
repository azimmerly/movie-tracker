import { useEffect, useRef } from "react";

export const useDebouncedCallback = <Args extends unknown[]>(
  callback: (...args: Args) => void,
  delay: number,
) => {
  const callbackRef = useRef(callback);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    callbackRef.current = callback;
  });

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const cancel = () => clearTimeout(timeoutRef.current);
  const debouncedCallback = (...args: Args) => {
    cancel();
    timeoutRef.current = setTimeout(() => callbackRef.current(...args), delay);
  };

  return [debouncedCallback, cancel] as const;
};
