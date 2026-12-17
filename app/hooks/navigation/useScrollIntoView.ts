import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

interface UseScrollIntoViewOptions {
  activeIndex: number;
  itemCount: number;
  /**
   * Delay before enabling scroll-into-view (avoids interrupting enter animations).
   * Set to 0 or omit to scroll immediately with no delay.
   * @default 0
   */
  mountDelay?: number;
  /** If true, also scroll the next item into view (for pagination indicators). */
  scrollNextItem?: boolean;
}

const findScrollContainer = (root: HTMLElement): HTMLElement => {
  let current: HTMLElement | null = root;
  while (current) {
    if (current.scrollHeight > current.clientHeight + 1) {
      const style = window.getComputedStyle(current);
      if (
        style.overflowY === "auto" ||
        style.overflowY === "scroll" ||
        current === root
      ) {
        return current;
      }
    }
    if (current.dataset?.viewId) {
      break;
    }
    current = current.parentElement;
  }
  return root;
};

const useScrollIntoView = ({
  activeIndex,
  itemCount,
  mountDelay = 0,
  scrollNextItem = false,
}: UseScrollIntoViewOptions) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLElement | null>(null);
  const [isMounted, setIsMounted] = useState(mountDelay === 0);

  useEffect(() => {
    if (!mountDelay) {
      setIsMounted(true);
      return;
    }
    const timerId = window.setTimeout(() => setIsMounted(true), mountDelay);
    return () => window.clearTimeout(timerId);
  }, [mountDelay]);

  const syncScroll = useCallback(() => {
    const container = containerRef.current;
    if (!isMounted || !container || !itemCount) return;

    const targetIndex = scrollNextItem ? activeIndex + 1 : activeIndex;
    const target = container.children[targetIndex] as HTMLElement | undefined;
    if (!target) return;

    let scrollContainer = scrollContainerRef.current;
    if (
      !scrollContainer ||
      !scrollContainer.isConnected ||
      scrollContainer.scrollHeight <= scrollContainer.clientHeight + 1
    ) {
      scrollContainer = findScrollContainer(container);
      scrollContainerRef.current = scrollContainer;
    }

    if (scrollContainer.scrollHeight <= scrollContainer.clientHeight + 1) {
      return;
    }

    const containerRect = scrollContainer.getBoundingClientRect();
    const itemRect = target.getBoundingClientRect();
    const scaleY =
      scrollContainer.clientHeight > 0 && containerRect.height > 0
        ? containerRect.height / scrollContainer.clientHeight
        : 1;

    let nextScrollTop: number | null = null;
    if (itemRect.top < containerRect.top) {
      nextScrollTop =
        scrollContainer.scrollTop + (itemRect.top - containerRect.top) / scaleY;
    } else if (itemRect.bottom > containerRect.bottom) {
      nextScrollTop =
        scrollContainer.scrollTop +
        (itemRect.bottom - containerRect.bottom) / scaleY;
    }

    if (nextScrollTop !== null) {
      scrollContainer.scrollTop = Math.max(0, nextScrollTop);
    }
  }, [activeIndex, isMounted, itemCount, scrollNextItem]);

  useLayoutEffect(() => {
    syncScroll();
  }, [syncScroll]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        scrollContainerRef.current = null;
        syncScroll();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [syncScroll]);

  return containerRef;
};

export default useScrollIntoView;
