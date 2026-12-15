import { useEffect } from "react";
import styled from "styled-components";
import { useSettings } from "@/hooks";
import { APP_URL } from "@/utils/constants/api";
import pkg from "../../../package.json";

const MODEL_NUMBER = `V${pkg.version.replace(/\./g, "")}`;

const BackPanel = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
  height: 100%;
  padding: 28px 34px 26px;
  color: #b5c0c8;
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

const BrandLogo = styled.img`
  height: 65px;
  width: auto;
  display: block;
`;

const SpecialEdition = styled.div`
  margin-top: 10px;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.03em;
  color: #a4aeb6;
`;

const U2Badge = styled.div`
  margin-top: 8px;
  padding: 2px 10px;
  border-radius: 7px;
  background: #b5c0c8;
  color: #f4f6f8;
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

const StorageBadge = styled.div`
  padding: 3px 12px;
  border-radius: 8px;
  border: 2px solid #c5ccd2;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: #b5c0c8;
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
  color: #b5c0c8;
  transform: scale(0.78);
  transform-origin: center;
`;

const BadgeRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: #b5c0c8;
`;

const BackCase = () => {
  const { deviceTheme, deviceSide, setDeviceSide } = useSettings();
  const isU2 = deviceTheme === "u2";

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
        <BrandLogo alt="mePod" src={`${APP_URL}/mepod-logo-etched.png`} />
        {isU2 && (
          <>
            <SpecialEdition>Special Edition</SpecialEdition>
            <U2Badge>U2</U2Badge>
          </>
        )}
      </CenterGroup>
      <BottomGroup>
        <StorageBadge>{isU2 ? "30" : "160"}GB</StorageBadge>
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
              stroke="#eef1f4"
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
