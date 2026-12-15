import { useMemo } from "react";

import { popInAnimation } from "@/animation";
import { SelectableListOption } from "@/components";
import { motion } from "motion/react";
import {
  useEventListener,
  useMenuHideView,
  useOptionSelect,
  useScrollHandler,
  useViewContext,
} from "@/hooks";
import { PopupInstance } from "@/providers/ViewContextProvider";
import styled, { css } from "styled-components";
import { IpodEvent } from "@/utils/events";

interface RootContainerProps {
  index: number;
}

/** Responsible for putting the view at the proper z-index. */
export const RootContainer = styled(motion.div)<RootContainerProps>`
  z-index: ${(props) => props.index};
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 0;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  background: #ffffff;
`;

interface ContentTransitionContainerProps {
  $isHidden: boolean;
}

/** Full-screen 6th-gen iPod Classic confirmation dialogue. */
const ContentTransitionContainer = styled.div<ContentTransitionContainerProps>`
  position: relative;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  width: 100%;
  height: 100%;
  padding: 0;
  color: #111111;
  font-weight: 500;
  text-align: center;
  overflow: hidden;
`;

const TitleText = styled.h3`
  margin: 0;
  height: 20px;
  padding: 0 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: #111111;
  background: linear-gradient(180deg, #feffff 0%, #b1b6b9 100%);
  border-bottom: 1px solid #7995a3;
  flex-shrink: 0;
`;

const DescriptionText = styled.p`
  margin: 0;
  padding: 14px 16px;
  font-size: 13px;
  line-height: 1.4;
  font-weight: 400;
  color: #222222;
  white-space: pre-line;
  overflow-wrap: anywhere;
  word-break: break-word;
  overflow-y: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1 1 auto;
  min-height: 0;
`;

const OptionsContainer = styled.div`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
`;

const OptionText = styled.h3`
  margin: 0;
  padding: 6px 10px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: inherit;
`;

const OptionContainer = styled.div<{ $highlighted: boolean }>`
  width: 100%;
  min-width: 0;
  text-align: center;
  border-top: 1px solid #e0e3e7;
  cursor: pointer;
  color: #111111;
  background: #ffffff;

  ${({ $highlighted }) =>
    $highlighted &&
    css`
      color: #ffffff;
      background: linear-gradient(180deg, #52a8fa 0%, #2076eb 100%);
      border-top-color: #2c7be5;
    `};
`;

interface Props {
  viewStack: PopupInstance[];
  index: number;
  isHidden: boolean;
}

const Popup = ({ viewStack, index, isHidden }: Props) => {
  const viewOptions = viewStack[index];
  useMenuHideView(viewOptions.id);
  const { hideView } = useViewContext();

  const listOptions: SelectableListOption[] = useMemo(() => {
    const listOptions = viewOptions.listOptions ?? [];

    return listOptions.length
      ? listOptions
      : [
          {
            type: "action",
            label: "Done",
            onSelect: () => {},
          },
        ];
  }, [viewOptions.listOptions]);

  const defaultSelected = viewOptions.defaultSelectedIndex != null
    ? listOptions[viewOptions.defaultSelectedIndex]
    : undefined;

  const [scrollIndex] = useScrollHandler(viewOptions.id, listOptions, defaultSelected);

  useOptionSelect({ id: viewOptions.id, options: listOptions, index: scrollIndex });

  useEventListener<IpodEvent>("centerclick", () => {
    if (isHidden) return;
    hideView();
  });

  return (
    <RootContainer
      data-view-id={viewOptions.id}
      index={index}
      {...popInAnimation}
    >
      <ContentTransitionContainer $isHidden={isHidden}>
        <TitleText>{viewOptions.title}</TitleText>
        <DescriptionText>{viewOptions.description}</DescriptionText>
        <OptionsContainer>
          {listOptions.map((option, i) => (
            <OptionContainer
              key={`popup-option-${option.label}`}
              $highlighted={scrollIndex === i}
              onClick={() => {
                if (option.type === "action") {
                  option.onSelect();
                }
                hideView();
              }}
            >
              <OptionText>{option.label}</OptionText>
            </OptionContainer>
          ))}
        </OptionsContainer>
      </ContentTransitionContainer>
    </RootContainer>
  );
};

export default Popup;
