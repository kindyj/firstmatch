import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Whether the device asks for less movement. Null until it has answered. */
export function useReducedMotion(): boolean | null {
  const [isReduced, setIsReduced] = useState<boolean | null>(null);
  useEffect(() => {
    let isInUse = true;
    // A device that cannot say is taken to ask for less, which shows everything and moves nothing.
    AccessibilityInfo.isReduceMotionEnabled().then(
      (answer) => isInUse && setIsReduced(answer),
      () => isInUse && setIsReduced(true),
    );
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setIsReduced);
    return () => {
      isInUse = false;
      subscription.remove();
    };
  }, []);
  return isReduced;
}
