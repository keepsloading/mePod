import styled from "styled-components";
import { Screen, Unit } from "@/utils/constants";
import { DeviceThemeName, getTheme } from "@/utils/themes";

export const FloatingToolbar = styled.div`
  position: fixed;
  bottom: max(env(safe-area-inset-bottom), 14px);
  right: max(env(safe-area-inset-right), 14px);
  z-index: 50;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100vw - 24px);
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
`;

export const RightControlColumn = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
`;

const getToolbarPalette = (deviceTheme: DeviceThemeName) => {
  switch (deviceTheme) {
    case "black":
      return {
        trayBg: "linear-gradient(180deg, #2d2f33 0%, #1c1d20 100%)",
        trayBorder: "#141517",
        trayHighlight: "rgba(255, 255, 255, 0.08)",
        btnBg: "linear-gradient(180deg, #3c3e42 0%, #242528 100%)",
        btnHoverBg: "linear-gradient(180deg, #4b4d52 0%, #2e3034 100%)",
        btnActiveBg: "linear-gradient(180deg, #202124 0%, #343538 100%)",
        btnBorder: "#17181a",
        btnColor: "#f2f4f7",
        activeBg: "linear-gradient(180deg, #5eb2ff 0%, #1d6ee0 100%)",
        activeHoverBg: "linear-gradient(180deg, #70beff 0%, #2a7cee 100%)",
        activeBorder: "#1554b0",
        activeColor: "#ffffff",
        readoutBg: "linear-gradient(180deg, #1b1c1e 0%, #252629 100%)",
        readoutBorder: "#141517",
        readoutColor: "#e8ebef",
      };
    case "u2":
      return {
        trayBg: "linear-gradient(180deg, #2a292c 0%, #18181a 100%)",
        trayBorder: "#111113",
        trayHighlight: "rgba(255, 255, 255, 0.08)",
        btnBg: "linear-gradient(180deg, #363639 0%, #1e1e20 100%)",
        btnHoverBg: "linear-gradient(180deg, #46464a 0%, #29292c 100%)",
        btnActiveBg: "linear-gradient(180deg, #19191b 0%, #2d2d30 100%)",
        btnBorder: "#121214",
        btnColor: "#ffffff",
        activeBg: "linear-gradient(180deg, #e72b34 0%, #b9171f 100%)",
        activeHoverBg: "linear-gradient(180deg, #f13b43 0%, #ca1d25 100%)",
        activeBorder: "#7a0e13",
        activeColor: "#ffffff",
        readoutBg: "linear-gradient(180deg, #171719 0%, #222225 100%)",
        readoutBorder: "#111113",
        readoutColor: "#ffffff",
      };
    case "mnelia":
      return {
        trayBg: "linear-gradient(180deg, #8677ce 0%, #b44f82 100%)",
        trayBorder: "#5f4d98",
        trayHighlight: "rgba(255, 255, 255, 0.2)",
        btnBg: "linear-gradient(180deg, #a695e2 0%, #8070cc 100%)",
        btnHoverBg: "linear-gradient(180deg, #b5a6eb 0%, #8f80da 100%)",
        btnActiveBg: "linear-gradient(180deg, #6e5dbe 0%, #9282d8 100%)",
        btnBorder: "#5d4b99",
        btnColor: "#ffffff",
        activeBg: "linear-gradient(180deg, #f25388 0%, #cb2e64 100%)",
        activeHoverBg: "linear-gradient(180deg, #f76596 0%, #d93b71 100%)",
        activeBorder: "#9c1e4a",
        activeColor: "#ffffff",
        readoutBg: "linear-gradient(180deg, #6957ae 0%, #7d6cc6 100%)",
        readoutBorder: "#564493",
        readoutColor: "#ffffff",
      };
    case "silver":
    default:
      return {
        trayBg: "linear-gradient(180deg, #e4e7ec 0%, #cbd0d7 100%)",
        trayBorder: "#969da7",
        trayHighlight: "rgba(255, 255, 255, 0.55)",
        btnBg: "linear-gradient(180deg, #fbfcfd 0%, #dfe3e8 52%, #c9cfd7 100%)",
        btnHoverBg:
          "linear-gradient(180deg, #ffffff 0%, #edf1f5 52%, #d4dae2 100%)",
        btnActiveBg: "linear-gradient(180deg, #c7cdd5 0%, #e1e5ea 100%)",
        btnBorder: "#8d95a0",
        btnColor: "#22252a",
        activeBg: "linear-gradient(180deg, #62b6ff 0%, #2076eb 100%)",
        activeHoverBg: "linear-gradient(180deg, #6fc0ff 0%, #2b80f2 100%)",
        activeBorder: "#1b5ec2",
        activeColor: "#ffffff",
        readoutBg: "linear-gradient(180deg, #eaedf1 0%, #f8f9fb 100%)",
        readoutBorder: "#9aa2ad",
        readoutColor: "#1f2328",
      };
  }
};

export const ToolbarTray = styled.div<{
  $deviceTheme: DeviceThemeName;
  $mobileExpanded: boolean;
}>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 44px;
  padding: 0 3px;
  border-radius: 9999px;
  background: ${({ $deviceTheme }) => getToolbarPalette($deviceTheme).trayBg};
  border: 1px solid
    ${({ $deviceTheme }) => getToolbarPalette($deviceTheme).trayBorder};
  box-shadow:
    0 2px 8px rgba(0, 0, 0, 0.34),
    inset 0 1px 0
      ${({ $deviceTheme }) => getToolbarPalette($deviceTheme).trayHighlight};
  max-width: calc(100vw - 74px);
  overflow: visible;

  & > button {
    width: 36px;
    height: 36px;
  }

  ${Screen.SM.MediaQuery} {
    display: ${({ $mobileExpanded }) =>
      $mobileExpanded ? "inline-flex" : "none"};
    height: 40px;
    padding: 0 3px;
    overflow-x: auto;
    scrollbar-width: none;

    & > button {
      width: 32px;
      height: 32px;
    }

    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

export const ToolbarTooltip = styled.span`
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%) translateY(2px);
  padding: 3px 7px;
  border-radius: 4px;
  background: linear-gradient(180deg, #feffff 0%, #d6dce3 100%);
  border: 1px solid #7995a3;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  color: #111111;
  font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial,
    sans-serif;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  pointer-events: none;
  z-index: 60;
  opacity: 0;
  transition:
    opacity 0.12s ease,
    transform 0.12s ease;

  @media (hover: none) and (pointer: coarse) {
    display: none;
  }
`;

export const ToolbarButton = styled.button<{
  $deviceTheme: DeviceThemeName;
  $active?: boolean;
  $desktopOnly?: boolean;
  $mobileOnly?: boolean;
  $tooltipSide?: "top" | "left";
}>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 9999px;
  border: 1px solid
    ${({ $deviceTheme, $active }) =>
      $active
        ? getToolbarPalette($deviceTheme).activeBorder
        : getToolbarPalette($deviceTheme).btnBorder};
  background: ${({ $deviceTheme, $active }) =>
    $active
      ? getToolbarPalette($deviceTheme).activeBg
      : getToolbarPalette($deviceTheme).btnBg};
  box-shadow: ${({ $deviceTheme, $active }) =>
    $active
      ? "0 1px 3px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.35)"
      : `0 1px 3px rgba(0, 0, 0, 0.22), inset 0 1px 0 ${getToolbarPalette($deviceTheme).trayHighlight}`};
  color: ${({ $deviceTheme, $active }) =>
    $active
      ? getToolbarPalette($deviceTheme).activeColor
      : getToolbarPalette($deviceTheme).btnColor};
  font-size: 18px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition:
    opacity 0.12s ease,
    box-shadow 0.12s ease,
    background 0.12s ease;

  ${({ $tooltipSide }) =>
    $tooltipSide === "left" &&
    `
    & ${ToolbarTooltip} {
      bottom: auto;
      left: auto;
      right: calc(100% + 10px);
      top: 50%;
      transform: translateY(-50%) translateX(2px);
    }

    &:hover:not(:disabled) ${ToolbarTooltip},
    &:focus-visible ${ToolbarTooltip} {
      opacity: 1;
      transform: translateY(-50%) translateX(0);
    }
  `}

  &:hover:not(:disabled) {
    background: ${({ $deviceTheme, $active }) =>
      $active
        ? getToolbarPalette($deviceTheme).activeHoverBg
        : getToolbarPalette($deviceTheme).btnHoverBg};
  }

  ${({ $tooltipSide }) =>
    $tooltipSide !== "left" &&
    `
    &:hover:not(:disabled) ${ToolbarTooltip},
    &:focus-visible ${ToolbarTooltip} {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
  `}

  &:active:not(:disabled) {
    background: ${({ $deviceTheme, $active }) =>
      $active
        ? getToolbarPalette($deviceTheme).activeBg
        : getToolbarPalette($deviceTheme).btnActiveBg};
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.32);
  }

  &:disabled {
    opacity: 0.38;
    cursor: not-allowed;
  }

  ${Screen.SM.MediaQuery} {
    width: 40px;
    height: 40px;
    font-size: 17px;
  }

  ${({ $desktopOnly }) =>
    $desktopOnly &&
    `
    ${Screen.SM.MediaQuery} {
      display: none;
    }
  `}

  ${({ $mobileOnly }) =>
    $mobileOnly &&
    `
    display: none;
    ${Screen.SM.MediaQuery} {
      display: inline-flex;
    }
  `}
`;

export const ChevronToggleButton = styled(ToolbarButton)`
  display: none;
  box-shadow:
    0 2px 8px rgba(0, 0, 0, 0.36),
    inset 0 1px 0
      ${({ $deviceTheme }) => getToolbarPalette($deviceTheme).trayHighlight};

  ${Screen.SM.MediaQuery} {
    display: inline-flex;
    width: 40px;
    height: 40px;
    min-width: 40px;
    min-height: 40px;
    flex-shrink: 0;
  }
`;

export const ZoomReadout = styled.span<{ $deviceTheme: DeviceThemeName }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  height: 36px;
  min-width: 50px;
  padding: 0 9px;
  border-radius: 9999px;
  border: 1px solid
    ${({ $deviceTheme }) => getToolbarPalette($deviceTheme).readoutBorder};
  background: ${({ $deviceTheme }) =>
    getToolbarPalette($deviceTheme).readoutBg};
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.18);
  color: ${({ $deviceTheme }) => getToolbarPalette($deviceTheme).readoutColor};
  font-family: "Helvetica Neue", Helvetica, Arial, -apple-system,
    BlinkMacSystemFont, sans-serif;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
  user-select: none;
  -webkit-user-select: none;
  cursor: default;

  ${Screen.SM.MediaQuery} {
    height: 32px;
    min-width: 46px;
    font-size: 12px;
  }
`;

const getScrollbarPalette = (deviceTheme: DeviceThemeName) => {
  switch (deviceTheme) {
    case "black":
      return {
        track: "#1c1d20",
        thumb: "linear-gradient(180deg, #6b6d73 0%, #44464b 100%)",
        thumbColor: "#5a5c62",
        border: "#2a2b2f",
      };
    case "u2":
      return {
        track: "#171719",
        thumb: "linear-gradient(180deg, #e72b34 0%, #a5161d 100%)",
        thumbColor: "#de2029",
        border: "#381214",
      };
    case "mnelia":
      return {
        track: "#261c38",
        thumb: "linear-gradient(180deg, #a695e6 0%, #e14d86 100%)",
        thumbColor: "#a695e6",
        border: "#3f2e60",
      };
    case "silver":
    default:
      return {
        track: "#dfe3e8",
        thumb: "linear-gradient(180deg, #c2c8d0 0%, #989fa8 100%)",
        thumbColor: "#a9b0b9",
        border: "#c5cbd3",
      };
  }
};

export const ShellZoomViewport = styled.div<{
  $zoom: number;
  $deviceTheme: DeviceThemeName;
}>`
  position: fixed;
  inset: 0;
  display: flex;
  overflow: ${({ $zoom }) => ($zoom > 1 ? "auto" : "hidden")};
  scrollbar-width: thin;
  scrollbar-color: ${({ $deviceTheme }) =>
    `${getScrollbarPalette($deviceTheme).thumbColor} ${getScrollbarPalette($deviceTheme).track}`};

  &::-webkit-scrollbar {
    width: 9px;
    height: 9px;
  }

  &::-webkit-scrollbar-track {
    background: ${({ $deviceTheme }) =>
      getScrollbarPalette($deviceTheme).track};
    border-left: 1px solid
      ${({ $deviceTheme }) => getScrollbarPalette($deviceTheme).border};
  }

  &::-webkit-scrollbar-thumb {
    background: ${({ $deviceTheme }) =>
      getScrollbarPalette($deviceTheme).thumb};
    border-radius: 9999px;
    border: 2px solid
      ${({ $deviceTheme }) => getScrollbarPalette($deviceTheme).track};
  }

  &::-webkit-scrollbar-corner {
    background: ${({ $deviceTheme }) =>
      getScrollbarPalette($deviceTheme).track};
  }
`;

export const ShellZoomWrapper = styled.div<{ $zoom: number }>`
  display: flex;
  align-items: center;
  justify-content: center;
  margin: auto;
  height: 100%;
  width: 100%;
  zoom: ${({ $zoom }) => $zoom};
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
