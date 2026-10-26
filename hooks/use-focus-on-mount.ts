import { useEffect, type RefObject } from "react";

/**
 * Puts the cursor in a field when it appears, so a typed answer can be started without tapping first. It waits one tick because the
 * screens around it move focus to the question's heading when a question or step changes, and the field must win. Skipped when
 * `isEnabled` is false (an answer that is already locked).
 */
export function useFocusOnMount(ref: RefObject<HTMLInputElement | null>, isEnabled: boolean) {
  useEffect(() => {
    if (!isEnabled) return;
    const timer = setTimeout(() => ref.current?.focus({ preventScroll: true }), 0);
    return () => clearTimeout(timer);
  }, [ref, isEnabled]);
}
