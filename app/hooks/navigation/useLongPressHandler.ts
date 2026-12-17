import { useCallback, useRef } from "react";
import { useHapticFeedback } from "@/hooks";

const LONG_PRESS_THRESHOLD = 500;
const MAX_PRESS_DRIFT_PX = 16;

export interface UseLongPressHandlerProps {
  onLongPress: () => void;
  onPress: () => void;
  longPressThreshold?: number;
}

export const useLongPressHandler = ({
  onPress,
  onLongPress,
  longPressThreshold = LONG_PRESS_THRESHOLD,
}: UseLongPressHandlerProps) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const wasLongPressActivated = useRef(false);
  const isPressedRef = useRef(false);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const { triggerHaptics } = useHapticFeedback();

  const handleClearTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = null;
  }, []);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent) => {
      isPressedRef.current = true;
      wasLongPressActivated.current = false;
      startPointRef.current = { x: event.clientX, y: event.clientY };
      handleClearTimeout();
      timeoutRef.current = setTimeout(() => {
        if (!isPressedRef.current) return;
        wasLongPressActivated.current = true;
        triggerHaptics(); // Trigger haptic when long press activates
        onLongPress();
      }, longPressThreshold);
    },
    [handleClearTimeout, longPressThreshold, onLongPress, triggerHaptics]
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent) => {
      if (!isPressedRef.current || !startPointRef.current) return;
      const dx = event.clientX - startPointRef.current.x;
      const dy = event.clientY - startPointRef.current.y;
      if (Math.hypot(dx, dy) > MAX_PRESS_DRIFT_PX) {
        isPressedRef.current = false;
        handleClearTimeout();
      }
    },
    [handleClearTimeout]
  );

  const handlePointerUp = useCallback(() => {
    const wasPressed = isPressedRef.current;
    isPressedRef.current = false;
    startPointRef.current = null;

    if (wasLongPressActivated.current) {
      wasLongPressActivated.current = false;
    } else if (wasPressed) {
      onPress();
    }
    handleClearTimeout();
  }, [handleClearTimeout, onPress]);

  const handlePointerCancel = useCallback(() => {
    isPressedRef.current = false;
    startPointRef.current = null;
    handleClearTimeout();
  }, [handleClearTimeout]);

  const handlePointerLeave = useCallback(
    (event: React.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      isPressedRef.current = false;
      startPointRef.current = null;
      handleClearTimeout();
    },
    [handleClearTimeout]
  );

  return {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
    onPointerLeave: handlePointerLeave,
  };
};
