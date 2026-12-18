import { useMemo } from "react";

import { LoadingIndicator, LoadingScreen } from "@/components";
import ErrorScreen from "@/components/ErrorScreen";
import { SplitScreenPreview } from "@/components/previews";
import { ViewId, ViewProps } from "@/components/views/registry";
import { AnimatePresence, motion } from "motion/react";
import { useScrollIntoView } from "@/hooks";
import styled from "styled-components";

import SelectableListItem from "./SelectableListItem";

export const getConditionalOption = (
  condition?: boolean,
  option?: SelectableListOption
) => (option && condition ? [option] : []);

export type SelectableListOptionType =
  | "view"
  | "link"
  | "song"
  | "action"
  | "actionSheet"
  | "popup";

type SharedOptionProps = {
  type?: SelectableListOptionType;
  label: React.ReactNode;
  isSelected?: boolean;
  isPlaying?: boolean;
  sublabel?: string;
  preview?: SplitScreenPreview;
  imageUrl?: string;
  longPressOptions?: SelectableListOption[];
};

type ViewOptionProps<TViewId extends ViewId = ViewId> = {
  type: "view";
  /** A unique identifier for the next screen. */
  viewId: TViewId;
  /** Props to pass to the view component (type-safe via registry). */
  props?: ViewProps[TViewId];
  headerTitle?: string;
};

type LinkOptionProps = {
  type: "link";
  url: string;
};

type SongOptionProps = {
  type: "song";
  /** Options that will be used to fetch and play a song. */
  queueOptions: MediaApi.QueueOptions;
  /**
   * Show the Now Playing view after starting the song.
   * @default false
   */
  showNowPlayingView?: boolean;
};

type ActionOptionProps = {
  type: "action";
  onSelect: () => void;
};

export type PopupOptionProps = {
  type: "popup";
  listOptions?: SelectableListOption[];
  defaultSelectedIndex?: number;
  title: string;
  description?: string;
};

export type ActionSheetOptionProps = {
  type: "actionSheet";
  listOptions: SelectableListOption[];
};

/** Depending on the option type, certain properties will be available. */
export type SelectableListOption = SharedOptionProps &
  (
    | ViewOptionProps
    | LinkOptionProps
    | SongOptionProps
    | ActionOptionProps
    | ActionSheetOptionProps
    | PopupOptionProps
  );

const Container = styled.div`
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  scrollbar-color: #9da3ab #f2f2f4;

  &::-webkit-scrollbar {
    display: block;
    width: 8px;
  }

  &::-webkit-scrollbar-track {
    background: #f2f2f4;
    border-left: 1px solid #dcdce0;
  }

  &::-webkit-scrollbar-thumb {
    background: linear-gradient(90deg, #b8bec6 0%, #989fa8 100%);
    border-radius: 9999px;
    border: 1.5px solid #f2f2f4;
  }
`;

const LoadingContainer = styled(motion.div)`
  display: flex;
  justify-content: center;
  align-items: center;
  height: 2rem;
`;

interface Props {
  options: SelectableListOption[];
  activeIndex: number;
  loading?: boolean;
  loadingNextItems?: boolean;
  emptyMessage?: string;
  /** Custom component to render when the list is empty. Overrides emptyMessage. */
  emptyContent?: React.ReactNode;
  /** Custom renderer for each option. If omitted, uses the default SelectableListItem. */
  renderItem?: (option: SelectableListOption, index: number, isActive: boolean) => React.ReactNode;
}

const SelectableList = ({
  options,
  activeIndex,
  loading,
  loadingNextItems,
  emptyMessage = "Nothing to see here",
  emptyContent,
  renderItem,
}: Props) => {
  const fullOptions = useMemo(
    () => [
      ...options,
      ...getConditionalOption(loadingNextItems, {
        type: "action",
        label: (
          <LoadingContainer>
            <LoadingIndicator size={16} />
          </LoadingContainer>
        ),
        onSelect: () => {},
      }),
    ],
    [options, loadingNextItems]
  );

  const containerRef = useScrollIntoView({
    activeIndex,
    itemCount: fullOptions.length,
    mountDelay: 350,
    scrollNextItem: !!loadingNextItems,
  });

  return (
    <AnimatePresence>
      {loading ? (
        <LoadingScreen backgroundColor="white" />
      ) : options.length > 0 ? (
        <Container ref={containerRef}>
          {fullOptions.map((option, index) => {
            const isActive = index === activeIndex;
            return renderItem
              ? renderItem(option, index, isActive)
              : (
                <SelectableListItem
                  key={`option-${option.label}-${index}`}
                  option={option}
                  isActive={isActive}
                />
              );
          })}
        </Container>
      ) : (
        emptyContent ?? <ErrorScreen showImage={false} message={emptyMessage} />
      )}
    </AnimatePresence>
  );
};

export default SelectableList;
