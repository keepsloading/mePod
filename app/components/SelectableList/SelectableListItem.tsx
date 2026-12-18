import { memo, useMemo } from "react";
import styled, { css } from "styled-components";
import { Unit } from "@/utils/constants";

import { SelectableListOption } from ".";
import { useAudioPlaybackStatus } from "@/hooks";
import * as Utils from "@/utils";
import { DEFAULT_ARTWORK_URL } from "@/utils/constants/api";
import arrowRight from "@public/arrow_right.svg";
import volumeFull from "@public/volume_full.svg";

const LabelContainer = styled.div`
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-right: ${Unit.MD};
`;

const Label = styled.h3`
  margin: 0;
  padding: ${Unit.XXS};
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Sublabel = styled(Label)`
  padding: 0 ${Unit.XXS} ${Unit.XXS};
  margin-top: -4px;
  font-weight: normal;
  font-size: 12px;
  color: rgb(100, 100, 100);
`;

const Container = styled.div<{ $isActive?: boolean }>`
  display: flex;
  align-items: center;
  overflow: auto;

  ${(props) =>
    props.$isActive &&
    css`
      ${LabelContainer} {
        padding-right: 0;
      }

      ${Label}, ${Sublabel} {
        color: white;
      }
      background: linear-gradient(rgb(60, 184, 255) 0%, rgb(52, 122, 181) 100%);
    `};
`;

const Image = styled.img`
  height: 3rem;
  width: 3rem;
  margin-right: ${Unit.XXS};
`;

const Icon = styled.img<{ $size?: number }>`
  margin-left: auto;
  width: ${({ $size }) => ($size ? `${$size}px` : "auto")};
  height: ${({ $size }) => ($size ? `${$size}px` : "auto")};
`;

interface Props {
  option: SelectableListOption;
  isActive: boolean;
}

const SelectableListItem = ({ option, isActive }: Props) => {
  const { nowPlayingItemId, isPlaying: isPlayerPlaying } =
    useAudioPlaybackStatus();

  // Check if this specific song is currently playing
  const isPlayingSong = useMemo(() => {
    if (option.type !== "song" || !nowPlayingItemId) {
      return false;
    }

    const songId = Utils.getSongIdFromQueueOptions(
      option.queueOptions,
      option.queueOptions.startPosition
    );

    return songId === nowPlayingItemId;
  }, [option, nowPlayingItemId]);

  const isPlaying = (isPlayingSong || Boolean(option.isPlaying)) && isPlayerPlaying;

  return (
    <Container $isActive={isActive}>
      {option.imageUrl && (
        <Image
          alt=""
          src={option.imageUrl}
          referrerPolicy="no-referrer"
          onError={(e) => {
            const img = e.currentTarget;
            if (img.src !== DEFAULT_ARTWORK_URL) {
              img.onerror = null;
              img.src = DEFAULT_ARTWORK_URL;
            }
          }}
        />
      )}
      <LabelContainer>
        <Label>{option.label}</Label>
        {option.sublabel && <Sublabel>{option.sublabel}</Sublabel>}
      </LabelContainer>
      {isActive && <Icon src={arrowRight.src} />}
      {isPlaying && !isActive && (
        <Icon src={volumeFull.src} $size={16} style={{ marginRight: 8 }} />
      )}
    </Container>
  );
};

export default memo(SelectableListItem);
