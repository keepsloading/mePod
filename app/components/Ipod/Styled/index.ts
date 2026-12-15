import styled from "styled-components";
import { Screen, Unit } from "@/utils/constants";
import { DeviceThemeName, getTheme } from "@/utils/themes";

const FloatingDeviceButton = styled.button<{ $active: boolean }>`
  position: fixed;
  bottom: max(env(safe-area-inset-bottom), 14px);
  z-index: 50;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 9999px;
  border: 1px solid
    ${({ $active }) =>
      $active ? "rgba(0, 0, 0, 0.28)" : "rgba(255, 255, 255, 0.22)"};
  background: ${({ $active }) =>
    $active
      ? "linear-gradient(180deg, #f4f5f7 0%, #cfd3d9 100%)"
      : "linear-gradient(180deg, #2a2d34 0%, #14161a 100%)"};
  box-shadow: ${({ $active }) =>
    $active
      ? "0 2px 8px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.9)"
      : "0 2px 8px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.16)"};
  color: ${({ $active }) => ($active ? "#3a3f47" : "#e6e9ee")};
  cursor: pointer;
  transition:
    transform 0.18s ease,
    background 0.18s ease,
    box-shadow 0.18s ease;

  &:hover {
    transform: scale(1.06);
  }

  &:active {
    transform: scale(0.94);
  }
`;

export const MouseControlButton = styled(FloatingDeviceButton)`
  right: max(env(safe-area-inset-right), 14px);

  ${Screen.SM.MediaQuery} {
    display: none;
  }
`;

export const FlipCaseButton = styled(FloatingDeviceButton)`
  right: max(env(safe-area-inset-right), 60px);

  ${Screen.SM.MediaQuery} {
    right: max(env(safe-area-inset-right), 14px);
  }
`;

export const ShellFlipWrapper = styled.div`
  position: relative;
  height: 100%;
  width: 370px;
  max-height: 37em;
  margin: auto;
  perspective: 1400px;
  animation: descend 0.8s cubic-bezier(0.22, 1, 0.36, 1);

  ${Screen.SM.MediaQuery} {
    animation: none;
    width: 100vw;
    max-width: 430px;
    height: 100dvh;
    min-height: 100dvh;
    max-height: unset;
  }

  @keyframes descend {
    0% {
      transform: scale(0.85);
      opacity: 0;
    }

    100% {
      transform: scale(1);
      opacity: 1;
    }
  }
`;

export const ShellFlipper = styled.div<{ $flipped: boolean }>`
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
  transform: ${({ $flipped }) =>
    $flipped ? "rotateY(180deg)" : "rotateY(0deg)"};
`;

const BaseShell = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  border-radius: 30px;
  box-shadow: inset 0 0 2.4em #555;
  -webkit-box-reflect: below
    0px -webkit-gradient(
      linear,
      left top,
      left bottom,
      from(transparent),
      color-stop(50%, transparent),
      to(rgba(250, 250, 250, 0.3))
    );
  overflow: hidden;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;

  @media (prefers-color-scheme: dark) {
    box-shadow: inset 0 0 2.4em black;
  }

  ${Screen.SM.MediaQuery} {
    border-radius: 0;
    -webkit-box-reflect: unset;
  }
`;

export const Shell = styled(BaseShell)<{
  $deviceTheme: DeviceThemeName;
  $hidden?: boolean;
}>`
  background: ${({ $deviceTheme }) => getTheme($deviceTheme).body.background};
  pointer-events: ${({ $hidden }) => ($hidden ? "none" : "auto")};

  ${Screen.SM.MediaQuery} {
    padding: max(env(safe-area-inset-top), 14px) 16px
      max(env(safe-area-inset-bottom), 14px);
    justify-content: space-between;
  }
`;

const getBackShellBackground = (deviceTheme: DeviceThemeName) => {
  switch (deviceTheme) {
    case "u2":
      // Authentic glossy black stainless steel (5th Gen U2 Special Edition)
      return `linear-gradient(
        90deg,
        #0f1115 0%,
        #1c2027 12%,
        #2b313b 28%,
        #3a4250 50%,
        #2b313b 72%,
        #1c2027 88%,
        #0f1115 100%
      )`;
    case "mnelia":
      return `linear-gradient(
        90deg,
        #6d5aa3 0%,
        #967fd0 14%,
        #be9ed4 32%,
        #d8b8dc 50%,
        #be9ed4 68%,
        #967fd0 86%,
        #6d5aa3 100%
      )`;
    case "black":
    default:
      // Authentic 6th Gen iPod Classic (both Silver & Black use mirror silver stainless steel)
      return `linear-gradient(
        90deg,
        #a5abb2 0%,
        #e4e7ea 10%,
        #f5f7f9 26%,
        #ffffff 50%,
        #f5f7f9 74%,
        #e4e7ea 90%,
        #a5abb2 100%
      )`;
  }
};

export const BackShell = styled(BaseShell)<{
  $deviceTheme: DeviceThemeName;
  $hidden?: boolean;
}>`
  transform: rotateY(180deg);
  pointer-events: ${({ $hidden }) => ($hidden ? "none" : "auto")};
  background: ${({ $deviceTheme }) => getBackShellBackground($deviceTheme)};
  box-shadow: ${({ $deviceTheme }) =>
    $deviceTheme === "u2"
      ? "inset 0 0 2.4em rgba(0, 0, 0, 0.88), inset 0 1px 2px rgba(255, 255, 255, 0.14)"
      : "inset 0 0 2.4em rgba(40, 44, 50, 0.78), inset 0 2px 3px rgba(255, 255, 255, 0.75)"};
`;

export const ScreenContainer = styled.div`
  position: relative;
  height: 260px;
  margin: ${Unit.LG} ${Unit.LG} 0;
  border: 4px solid black;
  border-radius: ${Unit.XS};
  overflow: hidden;
  background: white;
  animation: fadeFromBlack 0.4s ease-out;

  @keyframes fadeFromBlack {
    0% {
      filter: brightness(0);
    }
  }

  ${Screen.SM.MediaQuery} {
    flex: 0 0 auto;
    width: 100%;
    height: auto;
    aspect-ratio: 4 / 3;
    max-height: 44dvh;
    margin: 0;
    border: 4px solid #111;
    border-radius: 10px;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
  }
`;

export const ClickWheelContainer = styled.div`
  margin: auto;

  ${Screen.SM.MediaQuery} {
    flex: 1;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0;
  }
`;

export const Sticker = styled.div<{ $deviceTheme: DeviceThemeName }>`
  position: absolute;
  background: ${({ $deviceTheme }) =>
    getTheme($deviceTheme).body.sticker1?.background};
  ${({ $deviceTheme: deviceTheme }) =>
    getTheme(deviceTheme).body.sticker1?.styles ?? {}};
`;

export const Sticker2 = styled.div<{ $deviceTheme: DeviceThemeName }>`
  position: absolute;
  background: ${({ $deviceTheme }) =>
    getTheme($deviceTheme).body.sticker2?.background};
  ${({ $deviceTheme: deviceTheme }) =>
    getTheme(deviceTheme).body.sticker2?.styles ?? {}};
`;

export const Sticker3 = styled.div<{ $deviceTheme: DeviceThemeName }>`
  position: absolute;
  background: ${({ $deviceTheme }) =>
    getTheme($deviceTheme).body.sticker3?.background};
  ${({ $deviceTheme: deviceTheme }) =>
    getTheme(deviceTheme).body.sticker3?.styles ?? {}};
`;
