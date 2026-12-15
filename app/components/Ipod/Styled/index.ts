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
    perspective: 2200px;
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

export const ShellFlipper = styled.div<{
  $flipDeg: number;
  $is3d: boolean;
}>`
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: ${({ $is3d }) => ($is3d ? "preserve-3d" : "flat")};
  transition: ${({ $is3d }) =>
    $is3d ? "transform 1.1s cubic-bezier(0.42, 0.08, 0.32, 1)" : "none"};
  transform: ${({ $flipDeg, $is3d }) =>
    !$is3d ? "none" : `translateZ(-20px) rotateY(${$flipDeg}deg)`};

  ${Screen.SM.MediaQuery} {
    transform: ${({ $flipDeg, $is3d }) =>
      !$is3d ? "none" : `translateZ(-16px) rotateY(${$flipDeg}deg)`};
  }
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
  $is3d?: boolean;
}>`
  background: ${({ $deviceTheme }) => getTheme($deviceTheme).body.background};
  transform: ${({ $is3d }) => ($is3d ? "translateZ(20px)" : "none")};
  pointer-events: ${({ $hidden }) => ($hidden ? "none" : "auto")};

  ${Screen.SM.MediaQuery} {
    transform: ${({ $is3d }) => ($is3d ? "translateZ(16px)" : "none")};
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
        #050608 0%,
        #101318 14%,
        #1a1f27 32%,
        #252c37 50%,
        #1a1f27 68%,
        #101318 86%,
        #050608 100%
      )`;
    case "mnelia":
      return `linear-gradient(
        90deg,
        #59468e 0%,
        #836cb9 14%,
        #ab8ec5 32%,
        #c5a5cf 50%,
        #ab8ec5 68%,
        #836cb9 86%,
        #59468e 100%
      )`;
    case "black":
    default:
      // Authentic 6th Gen iPod Classic mirror stainless steel (rich cool steel, not bright white)
      return `linear-gradient(
        90deg,
        #767d85 0%,
        #aeb5bd 12%,
        #cfd5dc 28%,
        #e8ecf0 48%,
        #dce1e7 60%,
        #b8bfc7 82%,
        #727981 100%
      )`;
  }
};

const getSideEdgeGradient = (
  deviceTheme: DeviceThemeName,
  axis: "vertical" | "horizontal",
  reverse = false
) => {
  const angle =
    axis === "vertical"
      ? reverse
        ? "270deg"
        : "90deg"
      : reverse
        ? "0deg"
        : "180deg";
  switch (deviceTheme) {
    case "u2":
      return `linear-gradient(
        ${angle},
        #16191f 0%,
        #323946 32%,
        #515b6d 50%,
        #2b313c 72%,
        #101216 100%
      )`;
    case "mnelia":
      return `linear-gradient(
        ${angle},
        #7661ad 0%,
        #b696d6 35%,
        #e5c9e8 50%,
        #a885ca 75%,
        #68549b 100%
      )`;
    case "black":
    default:
      // Authentic 6th-gen iPod Classic: curved mirror stainless steel back -> crisp seam -> thin anodized front bezel
      return `linear-gradient(
        ${angle},
        #4e555e 0%,
        #b9c1ca 14%,
        #f7f9fb 38%,
        #ffffff 56%,
        #cfd6de 78%,
        #1e2228 84%,
        #3b4048 92%,
        #23272e 100%
      )`;
  }
};

export const BackShell = styled(BaseShell)<{
  $deviceTheme: DeviceThemeName;
  $hidden?: boolean;
}>`
  transform: rotateY(180deg) translateZ(20px);
  pointer-events: ${({ $hidden }) => ($hidden ? "none" : "auto")};
  background: ${({ $deviceTheme }) => getBackShellBackground($deviceTheme)};
  box-shadow: ${({ $deviceTheme }) =>
    $deviceTheme === "u2"
      ? "inset 0 0 2.6em rgba(0, 0, 0, 0.94), inset 0 1px 2px rgba(255, 255, 255, 0.1)"
      : "inset 0 0 2.6em rgba(24, 28, 34, 0.78), inset 0 2px 3px rgba(255, 255, 255, 0.45)"};

  ${Screen.SM.MediaQuery} {
    transform: rotateY(180deg) translateZ(16px);
  }
`;

const BaseSideEdge = styled.div<{ $deviceTheme: DeviceThemeName }>`
  position: absolute;
  pointer-events: none;
  backface-visibility: visible;
  border-radius: 0;
`;

export const MidChassisSlice = styled.div<{
  $deviceTheme: DeviceThemeName;
  $z: number;
}>`
  position: absolute;
  inset: 0;
  border-radius: 30px;
  pointer-events: none;
  transform: translateZ(${({ $z }) => `${$z}px`});
  background: ${({ $deviceTheme, $z }) => {
    if ($deviceTheme === "u2") {
      return $z > 14 ? "#14171c" : "#2b313c";
    }
    if ($deviceTheme === "mnelia") {
      return $z > 14 ? "#7a63ab" : "#b899d6";
    }
    if ($z > 14) {
      return "#2b3038";
    }
    return "linear-gradient(90deg, #98a0aa 0%, #f5f7f9 5%, #dde3e9 15%, #dde3e9 85%, #f5f7f9 95%, #98a0aa 100%)";
  }};

  ${Screen.SM.MediaQuery} {
    border-radius: 0;
    display: ${({ $z }) => (Math.abs($z) > 14 ? "none" : "block")};
  }
`;

export const SideEdgeLeft = styled(BaseSideEdge)`
  top: 29px;
  bottom: 29px;
  left: -20px;
  width: 40px;
  transform-origin: center;
  transform: rotateY(-90deg);
  background: ${({ $deviceTheme }) =>
    getSideEdgeGradient($deviceTheme, "vertical")};
  box-shadow:
    inset 0 6px 10px rgba(0, 0, 0, 0.22),
    inset 0 -6px 10px rgba(0, 0, 0, 0.25);

  ${Screen.SM.MediaQuery} {
    top: 0;
    bottom: 0;
    left: -16px;
    width: 32px;
  }
`;

export const SideEdgeRight = styled(BaseSideEdge)`
  top: 29px;
  bottom: 29px;
  right: -20px;
  width: 40px;
  transform-origin: center;
  transform: rotateY(90deg);
  background: ${({ $deviceTheme }) =>
    getSideEdgeGradient($deviceTheme, "vertical", true)};
  box-shadow:
    inset 0 6px 10px rgba(0, 0, 0, 0.22),
    inset 0 -6px 10px rgba(0, 0, 0, 0.25);

  ${Screen.SM.MediaQuery} {
    top: 0;
    bottom: 0;
    right: -16px;
    width: 32px;
  }
`;

export const SideEdgeTop = styled(BaseSideEdge)`
  left: 29px;
  right: 29px;
  top: -20px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 26px;
  transform-origin: center;
  transform: rotateX(90deg);
  background: ${({ $deviceTheme }) =>
    getSideEdgeGradient($deviceTheme, "horizontal")};

  ${Screen.SM.MediaQuery} {
    left: 0;
    right: 0;
    top: -16px;
    height: 32px;
  }
`;

export const SideEdgeBottom = styled(BaseSideEdge)`
  left: 29px;
  right: 29px;
  bottom: -20px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  transform-origin: center;
  transform: rotateX(-90deg);
  background: ${({ $deviceTheme }) =>
    getSideEdgeGradient($deviceTheme, "horizontal")};

  ${Screen.SM.MediaQuery} {
    left: 0;
    right: 0;
    bottom: -16px;
    height: 32px;
  }
`;

export const HoldSwitch = styled.div`
  width: 24px;
  height: 5px;
  border-radius: 3px;
  background: linear-gradient(90deg, #d8dfe6 0%, #9aa2ab 100%);
  box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.45);
`;

export const HeadphoneJack = styled.div`
  width: 9px;
  height: 9px;
  border-radius: 9999px;
  background: #141619;
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.45);
`;

export const DockSlot = styled.div`
  width: 56px;
  height: 6px;
  border-radius: 2px;
  background: #1b1e23;
  box-shadow:
    inset 0 1px 1px rgba(0, 0, 0, 0.8),
    0 0 0 1px rgba(255, 255, 255, 0.3);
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
