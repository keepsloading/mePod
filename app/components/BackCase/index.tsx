import { useEffect } from "react";
import styled from "styled-components";
import { useSettings } from "@/hooks";
import { APP_URL } from "@/utils/constants/api";
import { DeviceThemeName } from "@/utils/themes";
import pkg from "../../../package.json";

const MODEL_NUMBER = `V${pkg.version.replace(/\./g, "")}`;

interface BackplatePalette {
  etchColor: string;
  etchBorder: string;
  etchShadow: string;
  checkCutout: string;
  u2BadgeBg: string;
  u2BadgeText: string;
}

const getBackplatePalette = (theme: DeviceThemeName): BackplatePalette => {
  switch (theme) {
    case "u2":
      return {
        etchColor: "#c5cdd5",
        etchBorder: "rgba(197, 205, 213, 0.68)",
        etchShadow: "0 -1px 0 rgba(0, 0, 0, 0.55)",
        checkCutout: "#20252d",
        u2BadgeBg: "#c5cdd5",
        u2BadgeText: "#1c2027",
      };
    case "mnelia":
      return {
        etchColor: "#f3eaf8",
        etchBorder: "rgba(243, 234, 248, 0.72)",
        etchShadow: "0 1px 0 rgba(74, 42, 92, 0.35)",
        checkCutout: "#8c72b8",
        u2BadgeBg: "#f3eaf8",
        u2BadgeText: "#6d5aa3",
      };
    case "black":
    default:
      // Native iPod Classic 6th Gen silver stainless-steel laser etching
      return {
        etchColor: "#8b96a0",
        etchBorder: "rgba(139, 150, 160, 0.72)",
        etchShadow: "0 1px 0 rgba(255, 255, 255, 0.7)",
        checkCutout: "#eef1f4",
        u2BadgeBg: "#8b96a0",
        u2BadgeText: "#f4f6f8",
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
  padding: 28px 34px 26px;
  color: ${({ $palette }) => $palette.etchColor};
  text-shadow: ${({ $palette }) => $palette.etchShadow};
  user-select: none;
  cursor: pointer;
`;

const CenterGroup = styled.div`
  position: absolute;
  top: 46%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
`;

const BrandLogo = styled.div<{ $maskUrl: string; $color: string }>`
  height: 65px;
  width: 152px;
  background-color: ${({ $color }) => $color};
  -webkit-mask: url(${({ $maskUrl }) => $maskUrl}) center / contain no-repeat;
  mask: url(${({ $maskUrl }) => $maskUrl}) center / contain no-repeat;
`;

const SpecialEdition = styled.div`
  margin-top: 10px;
  font-family: "Helvetica Neue", Helvetica, Arial, -apple-system, sans-serif;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.03em;
`;

const U2Badge = styled.div<{ $bg: string; $text: string }>`
  margin-top: 8px;
  padding: 2px 10px;
  border-radius: 7px;
  background: ${({ $bg }) => $bg};
  color: ${({ $text }) => $text};
  text-shadow: none;
  font-family: "Helvetica Neue", Helvetica, Arial, -apple-system, sans-serif;
  font-size: 22px;
  font-weight: 600;
  letter-spacing: 0.04em;
`;

const BottomGroup = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 286px;
  gap: 14px;
`;

const StorageBadge = styled.div<{ $borderColor: string }>`
  padding: 3px 12px;
  border-radius: 8px;
  border: 2px solid ${({ $borderColor }) => $borderColor};
  font-family: "Helvetica Neue", Helvetica, Arial, -apple-system, sans-serif;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.01em;
`;

const Footer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: max-content;
  gap: 1.5px;
  text-align: center;
  font-family: "Helvetica Neue", Helvetica, Arial, -apple-system, sans-serif;
  font-size: 10px;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.01em;
  transform: scale(0.78);
  transform-origin: center;
`;

const BadgeRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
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
      <CenterGroup>
        <BrandLogo
          role="img"
          aria-label="mePod"
          $color={palette.etchColor}
          $maskUrl={`${APP_URL}/mepod-logo-etched.png`}
        />
        {isU2 && (
          <>
            <SpecialEdition>Special Edition</SpecialEdition>
            <U2Badge $bg={palette.u2BadgeBg} $text={palette.u2BadgeText}>
              U2
            </U2Badge>
          </>
        )}
      </CenterGroup>
      <BottomGroup>
        {!isU2 && (
          <StorageBadge $borderColor={palette.etchBorder}>160GB</StorageBadge>
        )}
        <Footer>
          <span>Designed for the Web · Assembled in Code</span>
          <span>Model No. {MODEL_NUMBER} · Powered by YouTube Music</span>
          <span>MIT License © 2026 mePod Classic</span>
        </Footer>
        <BadgeRow aria-hidden="true">
          {/* MP monogram */}
          <svg viewBox="0 0 28 24" width="24" height="20" fill="none">
            <path
              d="M3 20V4l5.5 8L14 4v16"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M17 20V4h5a4.5 4.5 0 0 1 0 9h-5"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {/* ME arc mark */}
          <svg viewBox="0 0 28 24" width="24" height="20" fill="none">
            <path
              d="M12 5a7 7 0 1 0 0 14"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M25 5a7 7 0 1 0 0 14M18 12h6"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
          {/* WEB framed badge */}
          <svg viewBox="0 0 38 24" width="32" height="20" fill="none">
            <rect
              x="1.5"
              y="2.5"
              width="35"
              height="19"
              rx="5"
              stroke="currentColor"
              strokeWidth="2"
            />
            <text
              x="19"
              y="15.5"
              textAnchor="middle"
              fill="currentColor"
              fontSize="9.5"
              fontWeight="700"
              fontFamily="sans-serif"
              letterSpacing="0.5"
            >
              WEB
            </text>
          </svg>
          {/* Solid circle checkmark */}
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
            <circle cx="12" cy="12" r="10" fill="currentColor" />
            <path
              d="M7.5 12.2l3 3 6-6.2"
              stroke={palette.checkCutout}
              strokeWidth="2.5"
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
