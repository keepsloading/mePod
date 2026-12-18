import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { popInAnimation } from "@/animation";
import { SelectableListOption } from "@/components";
import { motion } from "motion/react";
import {
  useMenuHideView,
  useOptionSelect,
  useScrollHandler,
  useSettings,
  useViewContext,
} from "@/hooks";
import { KeyboardInstance } from "@/providers/ViewContextProvider";
import styled from "styled-components";
import { playClickSound } from "@/utils/clickSound";
import { fetchYoutubeMusic } from "@/hooks/youtubeMusic/useYoutubeMusic";

interface RootContainerProps {
  index: number;
}

/** Responsible for putting the view at the proper z-index. */
export const RootContainer = styled(motion.div)<RootContainerProps>`
  z-index: ${(props) => props.index};
  position: absolute;
  bottom: 12px;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  user-select: none;
`;

interface ContentTransitionContainerProps {
  $isHidden: boolean;
}

/** Slides the view in from the bottom if it is at the top of the stack. */
const ContentTransitionContainer = styled.div<ContentTransitionContainerProps>`
  position: relative;
  width: 95%;
  padding: 10px 8px;
  background: linear-gradient(
    180deg,
    #ffffff 0%,
    #a9a9a9 9.7%,
    #232323 50.24%,
    #181d1b 89.58%
  );
  box-shadow: 0px 4px 5px rgba(0, 0, 0, 0.39);
  border-radius: 8px;
  color: white;
  pointer-events: auto;
`;

const NativeInputRow = styled.form`
  display: flex;
`;

const SuggestionsList = styled.div`
  display: flex;
  flex-direction: column;
  margin-bottom: 6px;
  border-radius: 4px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.14);
`;

const SuggestionButton = styled.button<{ $highlighted: boolean }>`
  display: flex;
  align-items: center;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  text-align: left;
  font-size: 13px;
  color: #fff;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  background: ${({ $highlighted }) =>
    $highlighted
      ? "linear-gradient(180deg, #62c4ff 0%, #258af9 100%)"
      : "transparent"};

  &:last-child {
    border-bottom: 0;
  }
`;

const NativeInput = styled.input<{ $focusedMode: boolean }>`
  width: 100%;
  min-width: 0;
  padding: 6px 8px;
  font-size: 14px;
  color: white;
  background: rgba(0, 0, 0, 0.65);
  border: 1px solid
    ${({ $focusedMode }) =>
      $focusedMode ? "#258af9" : "rgba(255, 255, 255, 0.25)"};
  box-shadow: ${({ $focusedMode }) =>
    $focusedMode ? "0 0 0 1px rgba(37, 138, 249, 0.45)" : "none"};
  border-radius: 4px;
  outline: none;
  transition: border-color 0.12s ease, box-shadow 0.12s ease;

  &::placeholder {
    color: rgba(255, 255, 255, 0.55);
  }
`;

const HiddenSubmitButton = styled.button`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
`;

interface Props {
  viewStack: KeyboardInstance[];
  index: number;
  isHidden: boolean;
}

const KeyboardInput = ({ viewStack, index, isHidden }: Props) => {
  const viewOptions = viewStack[index];
  useMenuHideView(viewOptions.id);
  const { clickSoundEnabled } = useSettings();
  const { hideView } = useViewContext();
  const [text, setText] = useState(viewOptions.initialValue ?? "");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isInputFocused, setIsInputFocused] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasNavigatedSuggestionsRef = useRef(false);
  const lastEnterSoundAtRef = useRef(0);
  const lastSubmitAtRef = useRef(0);
  const isSearchKeyboard = viewOptions.targetViewId === "search";

  const triggerClickSound = useCallback(() => {
    if (clickSoundEnabled) playClickSound();
  }, [clickSoundEnabled]);

  const triggerEnterSound = useCallback(() => {
    const now = Date.now();
    if (now - lastEnterSoundAtRef.current < 100) return;
    lastEnterSoundAtRef.current = now;
    triggerClickSound();
  }, [triggerClickSound]);

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isSearchKeyboard) {
      setSuggestions([]);
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void fetchYoutubeMusic<string[]>("suggestions", { q: trimmed })
        .then((items) => {
          if (!cancelled && Array.isArray(items)) {
            setSuggestions(items.slice(0, 4));
          }
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isSearchKeyboard, text]);

  const submitValue = useCallback(
    (explicitValue?: string) => {
      const now = Date.now();
      // Android can emit both Enter keydown and form submit for one action.
      // Deduplicate that paired event without blocking a quick retry.
      if (now - lastSubmitAtRef.current < 50) return;
      lastSubmitAtRef.current = now;
      const value = explicitValue ?? inputRef.current?.value ?? text;
      viewOptions.onEnterPress?.(value);
      hideView("keyboard");
    },
    [hideView, text, viewOptions]
  );

  const listOptions: SelectableListOption[] = useMemo(() => {
    if (!isSearchKeyboard || !suggestions.length) return [];
    return [
      ...suggestions.map((suggestion) => ({
        type: "action" as const,
        label: suggestion,
        onSelect: () => {
          triggerEnterSound();
          submitValue(suggestion);
        },
      })),
      {
        type: "action" as const,
        label: text,
        onSelect: () => {
          triggerEnterSound();
          submitValue(text);
        },
      },
    ];
  }, [isSearchKeyboard, submitValue, suggestions, text, triggerEnterSound]);

  const [scrollIndex, setScrollIndex] = useScrollHandler(
    viewOptions.id,
    listOptions
  );

  // Automatically highlight the top search suggestion when suggestions appear
  useEffect(() => {
    if (isSearchKeyboard && suggestions.length > 0) {
      setScrollIndex(0);
    }
  }, [isSearchKeyboard, setScrollIndex, suggestions]);

  const activeSuggestionIdx =
    isSearchKeyboard &&
    suggestions.length > 0 &&
    scrollIndex >= 0 &&
    scrollIndex < suggestions.length
      ? scrollIndex
      : -1;

  const isInputCursorSelected =
    !isSearchKeyboard ||
    suggestions.length === 0 ||
    scrollIndex >= suggestions.length;

  useEffect(() => {
    if (isSearchKeyboard && suggestions.length > 0 && isInputCursorSelected) {
      hasNavigatedSuggestionsRef.current = false;
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [isInputCursorSelected, isSearchKeyboard, suggestions.length]);

  const updateText = useCallback(
    (value: string) => {
      hasNavigatedSuggestionsRef.current = false;
      setText(value);
      setScrollIndex(0);
      viewOptions.onChange?.(value);
    },
    [setScrollIndex, viewOptions]
  );

  const submitText = useCallback(() => {
    const highlighted =
      hasNavigatedSuggestionsRef.current && activeSuggestionIdx >= 0
        ? suggestions[activeSuggestionIdx]
        : undefined;
    submitValue(highlighted);
  }, [activeSuggestionIdx, submitValue, suggestions]);

  const handleNativeChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value;
      updateText(next);
      triggerClickSound();
    },
    [triggerClickSound, updateText]
  );

  const handleNativeSubmit = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      triggerEnterSound();
      submitText();
    },
    [submitText, triggerEnterSound]
  );

  useOptionSelect({
    id: viewOptions.id,
    options: listOptions,
    index: scrollIndex,
  });

  return (
    <RootContainer
      data-view-id={viewOptions.id}
      index={index}
      {...popInAnimation}
    >
      <ContentTransitionContainer $isHidden={isHidden}>
        {isSearchKeyboard && suggestions.length > 0 && (
          <SuggestionsList>
            {suggestions.map((suggestion, idx) => (
              <SuggestionButton
                key={suggestion}
                type="button"
                $highlighted={idx === activeSuggestionIdx}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  triggerEnterSound();
                  submitValue(suggestion);
                }}
              >
                {suggestion}
              </SuggestionButton>
            ))}
          </SuggestionsList>
        )}
        <NativeInputRow onSubmit={handleNativeSubmit}>
          <NativeInput
            ref={inputRef}
            id={`ipod-keyboard-input-${viewOptions.id}-${index}`}
            name={`ipod-keyboard-input-${viewOptions.id}`}
            type="search"
            value={text}
            $focusedMode={isInputCursorSelected && isInputFocused}
            onChange={handleNativeChange}
            onFocus={() => {
              setIsInputFocused(true);
              hasNavigatedSuggestionsRef.current = false;
              if (suggestions.length > 0) {
                setScrollIndex(suggestions.length);
              }
            }}
            onBlur={() => {
              setIsInputFocused(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.stopPropagation();
                triggerEnterSound();
                submitText();
              } else if (e.key === "ArrowDown" && suggestions.length > 0) {
                e.preventDefault();
                e.stopPropagation();
                triggerClickSound();
                hasNavigatedSuggestionsRef.current = true;
                const next = Math.min(scrollIndex + 1, suggestions.length);
                setScrollIndex(next);
              } else if (e.key === "ArrowUp" && suggestions.length > 0) {
                e.preventDefault();
                e.stopPropagation();
                triggerClickSound();
                hasNavigatedSuggestionsRef.current = true;
                const prev = Math.max(scrollIndex - 1, 0);
                setScrollIndex(prev);
              }
            }}
            placeholder={
              isSearchKeyboard
                ? "Type to search · Enter or ClickWheel"
                : "Type & press Enter"
            }
            enterKeyHint="search"
            autoComplete="off"
            autoCapitalize="none"
          />
          <HiddenSubmitButton
            type="submit"
            tabIndex={-1}
            aria-label="Submit search"
          >
            Search
          </HiddenSubmitButton>
        </NativeInputRow>
      </ContentTransitionContainer>
    </RootContainer>
  );
};

export default KeyboardInput;
