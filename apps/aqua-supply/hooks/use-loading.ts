import { useEffect, useRef, useState } from 'react';

export function useLoadingProgress(loading: boolean): number {
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (loading) {
      if (intervalRef.current === null) {
        intervalRef.current = window.setInterval(() => {
          setProgress(prev => {
            const next = Math.min(prev + Math.random() * 5, 100);
            return next;
          });
        }, 100);
      }
    } else {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      // set progress to 90% when loading completes
      setProgress(90);
    }

    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [loading]);

  return Math.floor(progress);
}
