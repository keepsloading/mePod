import { useEffect } from "react";
import styled from "styled-components";
import { useSettings } from "@/hooks";
import { APP_URL } from "@/utils/constants/api";
import { DeviceThemeName } from "@/utils/themes";
import pkg from "../../../package.json";

const formatModelNumber = (version: string): string => {
  const [base, suffix = ""] = version.split(/[+-]/);
  const core = base.replace(/\./g, "");
  const fixMatch = suffix.match(/fix\.(\d+)/i);
  const fixNum = fixMatch ? fixMatch[1] : "0";
  return `V${core}-f${fixNum}`;
};

const MODEL_NUMBER = formatModelNumber(pkg.version);

interface BackplatePalette {
  etchColor: string;
  etchBorder: string;
  etchShadow: string;
  etchOpacity: number;
  blendMode: string;
  checkCutout: string;
  u2BadgeBg: string;
  u2BadgeText: string;
  rimHighlight: string;
}

const getBackplatePalette = (theme: DeviceThemeName): BackplatePalette => {
  switch (theme) {
    case "u2":
      return {
        etchColor: "#9ea7b1",
        etchBorder: "rgba(158, 167, 177, 0.45)",
        etchShadow: "0 -1px 0 rgba(0, 0, 0, 0.72)",
        etchOpacity: 0.54,
        blendMode: "screen",
        checkCutout: "#14181f",
        u2BadgeBg: "#9ea7b1",
        u2BadgeText: "#14181f",
        rimHighlight: "rgba(255, 255, 255, 0.08)",
      };
    case "mnelia":
      return {
        etchColor: "#e6daf0",
        etchBorder: "rgba(230, 218, 240, 0.48)",
        etchShadow: "0 1px 0 rgba(56, 34, 78, 0.42)",
        etchOpacity: 0.66,
        blendMode: "screen",
        checkCutout: "#7c63a8",
        u2BadgeBg: "#e6daf0",
        u2BadgeText: "#5f4c92",
        rimHighlight: "rgba(255, 255, 255, 0.24)",
      };
    case "black":
    default:
      // Native iPod Classic 6th Gen silver stainless-steel laser etching
      return {
        etchColor: "#636d78",
        etchBorder: "rgba(99, 109, 120, 0.56)",
        etchShadow: "0 1px 0 rgba(255, 255, 255, 0.45)",
        etchOpacity: 0.76,
        blendMode: "multiply",
        checkCutout: "#d5dce2",
        u2BadgeBg: "#636d78",
        u2BadgeText: "#dfe4e9",
        rimHighlight: "rgba(255, 255, 255, 0.42)",
      };
  }
};

const BackPanel = styled.div<{ $palette: BackplatePalette }>`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
  height: 100%;
  padding: 28px 34px 24px;
  color: ${({ $palette }) => $palette.etchColor};
  text-shadow: ${({ $palette }) => $palette.etchShadow};
  box-shadow: inset 0 0 0 1px ${({ $palette }) => $palette.rimHighlight};
  border-radius: inherit;
  user-select: none;
  cursor: pointer;
`;

const EtchLayer = styled.div<{ $palette: BackplatePalette }>`
  opacity: ${({ $palette }) => $palette.etchOpacity};
  mix-blend-mode: ${({ $palette }) => $palette.blendMode};
`;

const CenterGroup = styled(EtchLayer)`
  position: absolute;
  top: 43%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
`;

const BrandLogo = styled.div<{ $maskUrl: string; $color: string }>`
  height: 62px;
  width: 146px;
  background-color: ${({ $color }) => $color};
  -webkit-mask: url(${({ $maskUrl }) => $maskUrl}) center / contain no-repeat;
  mask: url(${({ $maskUrl }) => $maskUrl}) center / contain no-repeat;
`;

const SpecialEdition = styled.div`
  margin-top: 10px;
  font-family: "Helvetica Neue", Helvetica, Arial, -apple-system, sans-serif;
  font-size: 12.5px;
  font-weight: 500;
  letter-spacing: 0.03em;
`;

const U2Badge = styled.div<{ $bg: string; $text: string }>`
  margin-top: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 7px;
  border-radius: 6px;
  background: ${({ $bg }) => $bg};
  color: ${({ $text }) => $text};
  text-shadow: none;
  font-family: "Helvetica Neue", Helvetica, Arial, -apple-system, sans-serif;
  font-variant-numeric: lining-nums;
  font-size: 20px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.02em;
`;

const BottomGroup = styled(EtchLayer)`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 286px;
  gap: 11px;
`;

const StorageBadge = styled.div<{ $borderColor: string }>`
  padding: 2.5px 11px;
  border-radius: 7px;
  border: 1.5px solid ${({ $borderColor }) => $borderColor};
  font-family: "Helvetica Neue", Helvetica, Arial, -apple-system, sans-serif;
  font-size: 14.5px;
  font-weight: 600;
  letter-spacing: 0.015em;
`;

const Footer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5px;
  text-align: center;
  font-family: "Helvetica Neue", Helvetica, Arial, -apple-system, sans-serif;
  font-size: 8.5px;
  font-weight: 400;
  line-height: 1.3;
  letter-spacing: 0.01em;
  opacity: 0.88;
`;

const BadgeRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  opacity: 0.92;
`;

const BackCase = () => {
  const { deviceTheme, deviceSide, setDeviceSide } = useSettings();
  const isU2 = deviceTheme === "u2";
  const palette = getBackplatePalette(deviceTheme);

  useEffect(() => {
    if (deviceSide !== "back") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDeviceSide("front");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deviceSide, setDeviceSide]);

  return (
    <BackPanel
      $palette={palette}
      role="button"
      tabIndex={0}
      aria-label="Flip back to front of mePod"
      onClick={() => setDeviceSide("front")}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setDeviceSide("front");
        }
      }}
    >
      <CenterGroup $palette={palette}>
        <BrandLogo
          role="img"
          aria-label="mePod"
          $color={palette.etchColor}
          $maskUrl={`${APP_URL}/mepod-logo-etched.png`}
        />
        {isU2 && (
          <>
            <SpecialEdition>Special Edition</SpecialEdition>
            <U2Badge
              $bg={palette.u2BadgeBg}
              $text={palette.u2BadgeText}
              aria-label="U2"
            >
              U2
            </U2Badge>
          </>
        )}
      </CenterGroup>
      <BottomGroup $palette={palette}>
        {!isU2 && (
          <StorageBadge $borderColor={palette.etchBorder}>160GB</StorageBadge>
        )}
        <Footer>
          <span>Designed for the Web · Assembled in Code</span>
          <span>Model No. {MODEL_NUMBER} · Powered by YouTube Music</span>
          <span>MIT License © 2026 mePod Classic</span>
        </Footer>
        <BadgeRow aria-hidden="true">
          {/* Sharp geometric MP regulatory mark */}
          <svg viewBox="0 0 28 20" width="22" height="16" fill="none">
            <path
              d="M2.5 17.5V2.5L8.5 11.5L14.5 2.5V17.5"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
            <path
              d="M17.5 17.5V2.5H22.2C24.4 2.5 25.8 3.9 25.8 6.1C25.8 8.3 24.4 9.7 22.2 9.7H17.5"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </svg>
          {/* Crisp CE-style mark */}
          <svg viewBox="0 0 28 20" width="22" height="16" fill="none">
            <path
              d="M12.5 3.5A6.5 6.5 0 1 0 12.5 16.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="butt"
            />
            <path
              d="M25.5 3.5A6.5 6.5 0 1 0 25.5 16.5M19 10H24.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="butt"
            />
          </svg>
          {/* Thin VCI-style framed WEB mark */}
          <svg viewBox="0 0 36 20" width="28" height="16" fill="none">
            <rect
              x="1.2"
              y="1.6"
              width="33.6"
              height="16.8"
              rx="4"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <text
              x="18"
              y="13"
              textAnchor="middle"
              fill="currentColor"
              fontSize="8.5"
              fontWeight="600"
              fontFamily="Helvetica Neue, Arial, sans-serif"
              letterSpacing="0.5"
            >
              WEB
            </text>
          </svg>
          {/* C-Tick style solid circle checkmark */}
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none">
            <circle cx="10" cy="10" r="8.5" fill="currentColor" />
            <path
              d="M6.2 10.2L8.8 12.8L14 7.4"
              stroke={palette.checkCutout}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </BadgeRow>
      </BottomGroup>
    </BackPanel>
  );
};

export default BackCase;
