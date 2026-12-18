"use client";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import {
  AudioPlayerProvider,
  SettingsContext,
  SettingsProvider,
  useYoutubeMusic,
  YouTubeMusicProvider,
} from "@/hooks";
import { playClickSound, playFlipSound, preloadClickSound } from "@/utils/clickSound";
import { triggerFlipHaptics } from "@/hooks/useHapticFeedback";
import { APP_URL } from "@/utils/constants/api";
import { ClickWheel, ViewManager } from "@/components";
import BackCase from "@/components/BackCase";
import {
  BackShell,
  ChevronToggleButton,
  DockSlot,
  FloatingToolbar,
  HeadphoneJack,
  HoldSwitch,
  MidChassisSlice,
  RightControlColumn,
  ScreenContainer,
  ClickWheelContainer,
  Shell,
  ShellFlipWrapper,
  ShellFlipper,
  ShellZoomViewport,
  ShellZoomWrapper,
  SideEdgeBottom,
  SideEdgeLeft,
  SideEdgeRight,
  SideEdgeTop,
  Sticker,
  Sticker2,
  Sticker3,
  ToolbarButton,
  ToolbarDivider,
  ToolbarSegmentButton,
  ToolbarTooltip,
  ToolbarTray,
  ZoomReadout,
} from "@/components/Ipod/Styled";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ViewContextProvider from "@/providers/ViewContextProvider";
import { GlobalStyles } from "@/components/Ipod/GlobalStyles";

const StartupOverlay = styled.div<{ $hidden: boolean }>`
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  background: #000000;
  opacity: ${({ $hidden }) => ($hidden ? 0 : 1)};
  pointer-events: ${({ $hidden }) => ($hidden ? "none" : "auto")};
  transition: opacity 0.35s ease;
`;

const StartupLogo = styled.img`
  width: 76px;
  height: 76px;
  object-fit: contain;
`;

const AppleStyleSpinner = () => (
  <svg
    version="1.1"
    viewBox="0 0 2400 2400"
    width={24}
    height={24}
    aria-label="Loading"
  >
    <g strokeWidth="200" strokeLinecap="round" stroke="#ffffff" fill="none">
      <line x1="1200" y1="600" x2="1200" y2="100" />
      <line opacity="0.5" x1="1200" y1="2300" x2="1200" y2="1800" />
      <line opacity="0.917" x1="900" y1="680.4" x2="650" y2="247.4" />
      <line opacity="0.417" x1="1750" y1="2152.6" x2="1500" y2="1719.6" />
      <line opacity="0.833" x1="680.4" y1="900" x2="247.4" y2="650" />
      <line opacity="0.333" x1="2152.6" y1="1750" x2="1719.6" y2="1500" />
      <line opacity="0.75" x1="600" y1="1200" x2="100" y2="1200" />
      <line opacity="0.25" x1="2300" y1="1200" x2="1800" y2="1200" />
      <line opacity="0.667" x1="680.4" y1="1500" x2="247.4" y2="1750" />
      <line opacity="0.167" x1="2152.6" y1="650" x2="1719.6" y2="900" />
      <line opacity="0.583" x1="900" y1="1719.6" x2="650" y2="2152.6" />
      <line opacity="0.083" x1="1750" y1="247.4" x2="1500" y2="680.4" />
      <animateTransform
        attributeName="transform"
        attributeType="XML"
        type="rotate"
        keyTimes="0;0.08333;0.16667;0.25;0.33333;0.41667;0.5;0.58333;0.66667;0.75;0.83333;0.91667"
        values="0 1199 1199;30 1199 1199;60 1199 1199;90 1199 1199;120 1199 1199;150 1199 1199;180 1199 1199;210 1199 1199;240 1199 1199;270 1199 1199;300 1199 1199;330 1199 1199"
        dur="0.83333s"
        begin="0s"
        repeatCount="indefinite"
        calcMode="discrete"
      />
    </g>
  </svg>
);

const StartupGate = ({ children }: { children: React.ReactNode }) => {
  const { isAuthChecked } = useYoutubeMusic();
  const [assetsReady, setAssetsReady] = useState(false);
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  useEffect(() => {
    const minTimer = setTimeout(() => setMinDelayDone(true), 350);
    const maxTimer = setTimeout(() => setTimedOut(true), 6500);

    const markReady = () => setAssetsReady(true);
    if (document.readyState === "complete") {
      markReady();
    } else {
      window.addEventListener("load", markReady, { once: true });
    }

    return () => {
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
      window.removeEventListener("load", markReady);
    };
  }, []);

  const isReady = timedOut || (isAuthChecked && assetsReady && minDelayDone);

  useEffect(() => {
    if (!isReady) return;
    const fadeTimer = setTimeout(() => setUnmounted(true), 380);
    return () => clearTimeout(fadeTimer);
  }, [isReady]);

  return (
    <>
      {!unmounted && (
        <StartupOverlay $hidden={isReady} aria-hidden={isReady}>
          <StartupLogo alt="mePod" src={`${APP_URL}/mepod-logo.png`} />
          <AppleStyleSpinner />
        </StartupOverlay>
      )}
      {isReady ? children : null}
    </>
  );
};

const MIN_ZOOM = 0.7;
const MAX_ZOOM = 1.3;
const ZOOM_STEP = 0.1;
const ZOOM_STORAGE_KEY = "ipodZoomScale";

const clampZoom = (value: number) =>
  Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)) * 10) / 10;

const Ipod = () => {
  const [queryClient] = useState(() => new QueryClient());
  const [mouseControlEnabled, setMouseControlEnabled] = useState(false);
  const [controlsExpanded, setControlsExpanded] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDeg, setFlipDeg] = useState(0);
  const prevSideRef = useRef<"front" | "back" | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    preloadClickSound();
    try {
      const saved = parseFloat(localStorage.getItem(ZOOM_STORAGE_KEY) ?? "");
      if (Number.isFinite(saved) && saved > 0) {
        setZoomScale(clampZoom(saved));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const updateZoom = useCallback((updater: number | ((prev: number) => number)) => {
    setZoomScale((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      const clamped = clampZoom(next);
      try {
        localStorage.setItem(ZOOM_STORAGE_KEY, `${clamped}`);
      } catch {
        // Ignore storage errors
      }
      return clamped;
    });
  }, []);

  useEffect(() => {
    if (!controlsExpanded) return;

    const handleOutsideInteraction = (event: PointerEvent) => {
      if (
        toolbarRef.current &&
        !toolbarRef.current.contains(event.target as Node)
      ) {
        setControlsExpanded(false);
      }
    };

    const handleWindowBlur = () => setControlsExpanded(false);

    document.addEventListener("pointerdown", handleOutsideInteraction, true);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideInteraction,
        true
      );
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [controlsExpanded]);

  useEffect(() => {
    if (!mouseControlEnabled) return;

    const disableMouseControl = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMouseControlEnabled(false);
      }
    };

    window.addEventListener("keydown", disableMouseControl);
    return () => window.removeEventListener("keydown", disableMouseControl);
  }, [mouseControlEnabled]);

  return (
    <QueryClientProvider client={queryClient}>
      <GlobalStyles />
      <SettingsProvider>
        <ViewContextProvider>
          <YouTubeMusicProvider>
            <StartupGate>
              <AudioPlayerProvider>
                <SettingsContext.Consumer>
                  {([{ deviceTheme, deviceSide, clickSoundEnabled }, setSettings]) => {
                    if (prevSideRef.current === null) {
                      prevSideRef.current = deviceSide;
                      if (deviceSide === "back" && flipDeg !== 180) {
                        queueMicrotask(() => setFlipDeg(180));
                      }
                    } else if (prevSideRef.current !== deviceSide) {
                      prevSideRef.current = deviceSide;
                      if (flipTimerRef.current !== null) {
                        window.clearTimeout(flipTimerRef.current);
                      }
                      queueMicrotask(() => {
                        setIsFlipping(true);
                        setFlipDeg((deg) => deg + 180);
                      });
                      flipTimerRef.current = window.setTimeout(() => {
                        flipTimerRef.current = null;
                        setIsFlipping(false);
                        if (deviceSide === "front") {
                          setFlipDeg(0);
                        }
                      }, 1150);
                    }
                    const is3d = isFlipping || deviceSide === "back";
                    const handleFlipDevice = () =>
                      setSettings((prev) => {
                        const nextSide =
                          prev.deviceSide === "back" ? "front" : "back";
                        if (prev.clickSoundEnabled) {
                          playFlipSound(
                            nextSide === "back" ? "toBack" : "toFront"
                          );
                        }
                        if (prev.hapticsEnabled) {
                          triggerFlipHaptics();
                        }
                        return {
                          ...prev,
                          deviceSide: nextSide,
                        };
                      });

                    const flipIcon = (
                      <svg
                        viewBox="0 0 24 24"
                        width="16"
                        height="16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M17 3l3 3-3 3" />
                        <path d="M4 11V9a3 3 0 0 1 3-3h13" />
                        <path d="M7 21l-3-3 3-3" />
                        <path d="M20 13v2a3 3 0 0 1-3 3H4" />
                      </svg>
                    );

                    const flipLabel =
                      deviceSide === "back" ? "Flip to Front" : "Flip to Back";

                    return (
                    <>
                      <FloatingToolbar ref={toolbarRef}>
                        <ToolbarTray
                          $deviceTheme={deviceTheme}
                          $mobileExpanded={controlsExpanded}
                          $engaged={zoomScale !== 1 || controlsExpanded}
                        >
                          <ToolbarSegmentButton
                            type="button"
                            $deviceTheme={deviceTheme}
                            $mobileOnly
                            $edge="left"
                            $active={deviceSide === "back"}
                            aria-label={flipLabel}
                            aria-pressed={deviceSide === "back"}
                            onClick={handleFlipDevice}
                          >
                            {flipIcon}
                            <ToolbarTooltip>{flipLabel}</ToolbarTooltip>
                          </ToolbarSegmentButton>
                          <ToolbarDivider
                            $deviceTheme={deviceTheme}
                            $mobileOnly
                          />
                          <ToolbarSegmentButton
                            type="button"
                            $deviceTheme={deviceTheme}
                            $edge="left"
                            aria-label="Zoom out"
                            disabled={zoomScale <= MIN_ZOOM}
                            onClick={() => {
                              if (clickSoundEnabled) {
                                playClickSound("press");
                              }
                              updateZoom(zoomScale - ZOOM_STEP);
                            }}
                          >
                            −
                            <ToolbarTooltip>Zoom Out</ToolbarTooltip>
                          </ToolbarSegmentButton>
                          <ToolbarDivider $deviceTheme={deviceTheme} />
                          <ZoomReadout
                            $deviceTheme={deviceTheme}
                            aria-label={`Zoom ${Math.round(zoomScale * 100)}%`}
                          >
                            {Math.round(zoomScale * 100)}%
                          </ZoomReadout>
                          <ToolbarDivider $deviceTheme={deviceTheme} />
                          <ToolbarSegmentButton
                            type="button"
                            $deviceTheme={deviceTheme}
                            $edge="right"
                            aria-label="Zoom in"
                            disabled={zoomScale >= MAX_ZOOM}
                            onClick={() => {
                              if (clickSoundEnabled) {
                                playClickSound("press");
                              }
                              updateZoom(zoomScale + ZOOM_STEP);
                            }}
                          >
                            +
                            <ToolbarTooltip>Zoom In</ToolbarTooltip>
                          </ToolbarSegmentButton>
                        </ToolbarTray>
                        <RightControlColumn>
                          <ToolbarButton
                            type="button"
                            $deviceTheme={deviceTheme}
                            $desktopOnly
                            $active={mouseControlEnabled}
                            aria-label={
                              mouseControlEnabled
                                ? "Disable mouse hover control"
                                : "Enable mouse hover control"
                            }
                            aria-pressed={mouseControlEnabled}
                            onClick={() => {
                              if (clickSoundEnabled) {
                                playClickSound("press");
                              }
                              setMouseControlEnabled((enabled) => !enabled);
                            }}
                          >
                            <svg
                              viewBox="0 0 24 24"
                              width="16"
                              height="16"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M5 3l14 8-6 2-3 6-5-16z" />
                            </svg>
                            <ToolbarTooltip>
                              {mouseControlEnabled
                                ? "Mouse Control: On"
                                : "Mouse Control: Off"}
                            </ToolbarTooltip>
                          </ToolbarButton>
                          <ToolbarButton
                            type="button"
                            $deviceTheme={deviceTheme}
                            $desktopOnly
                            $tooltipAlign="right"
                            $active={deviceSide === "back"}
                            aria-label={flipLabel}
                            aria-pressed={deviceSide === "back"}
                            onClick={handleFlipDevice}
                          >
                            {flipIcon}
                            <ToolbarTooltip>{flipLabel}</ToolbarTooltip>
                          </ToolbarButton>
                          <ChevronToggleButton
                            type="button"
                            $deviceTheme={deviceTheme}
                            $active={controlsExpanded}
                            aria-label={
                              controlsExpanded
                                ? "Collapse zoom controls"
                                : "Expand zoom controls"
                            }
                            aria-expanded={controlsExpanded}
                            onClick={() => {
                              if (clickSoundEnabled) {
                                playClickSound("press");
                              }
                              setControlsExpanded((open) => !open);
                            }}
                          >
                            <svg
                              viewBox="0 0 24 24"
                              width="16"
                              height="16"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              {controlsExpanded ? (
                                <path d="M9.5 6.5L15 12l-5.5 5.5" />
                              ) : (
                                <path d="M14.5 6.5L9 12l5.5 5.5" />
                              )}
                            </svg>
                            <ToolbarTooltip>
                              {controlsExpanded ? "Hide Zoom" : "Zoom"}
                            </ToolbarTooltip>
                          </ChevronToggleButton>
                        </RightControlColumn>
                      </FloatingToolbar>
                      <ShellZoomViewport $zoom={zoomScale} $deviceTheme={deviceTheme}>
                        <ShellZoomWrapper $zoom={zoomScale}>
                          <ShellFlipWrapper>
                        <ShellFlipper
                          $flipDeg={flipDeg}
                          $is3d={is3d}
                          onTransitionEnd={(e) => {
                            if (
                              e.target === e.currentTarget &&
                              e.propertyName === "transform"
                            ) {
                              if (flipTimerRef.current !== null) {
                                window.clearTimeout(flipTimerRef.current);
                                flipTimerRef.current = null;
                              }
                              setIsFlipping(false);
                              if (deviceSide === "front") {
                                setFlipDeg(0);
                              }
                            }
                          }}
                        >
                          <Shell
                            $deviceTheme={deviceTheme}
                            $hidden={deviceSide === "back"}
                            $is3d={is3d}
                            $rounded={zoomScale !== 1}
                          >
                            <Sticker $deviceTheme={deviceTheme} />
                            <Sticker2 $deviceTheme={deviceTheme} />
                            <Sticker3 $deviceTheme={deviceTheme} />
                            <ScreenContainer>
                              <ViewManager />
                            </ScreenContainer>
                            <ClickWheelContainer>
                              <ClickWheel
                                mouseControlEnabled={mouseControlEnabled}
                              />
                            </ClickWheelContainer>
                          </Shell>
                          <BackShell
                            $deviceTheme={deviceTheme}
                            $hidden={deviceSide !== "back"}
                            $rounded={zoomScale !== 1}
                          >
                            <BackCase />
                          </BackShell>
                          {is3d && (
                            <>
                              {[
                                18.5, 16, 13.5, 11, 8.5, 6, 3.5, 0, -3.5, -6,
                                -8.5, -11, -13.5, -16, -18.5,
                              ].map((z) => (
                                <MidChassisSlice
                                  key={z}
                                  $deviceTheme={deviceTheme}
                                  $z={z}
                                  $rounded={zoomScale !== 1}
                                />
                              ))}
                              <SideEdgeLeft
                                $deviceTheme={deviceTheme}
                                $rounded={zoomScale !== 1}
                              />
                              <SideEdgeRight
                                $deviceTheme={deviceTheme}
                                $rounded={zoomScale !== 1}
                              />
                              <SideEdgeTop
                                $deviceTheme={deviceTheme}
                                $rounded={zoomScale !== 1}
                              >
                                <HoldSwitch />
                                <HeadphoneJack />
                              </SideEdgeTop>
                              <SideEdgeBottom
                                $deviceTheme={deviceTheme}
                                $rounded={zoomScale !== 1}
                              >
                                <DockSlot />
                              </SideEdgeBottom>
                            </>
                          )}
                        </ShellFlipper>
                        </ShellFlipWrapper>
                        </ShellZoomWrapper>
                      </ShellZoomViewport>
                    </>
                    );
                  }}
                </SettingsContext.Consumer>
              </AudioPlayerProvider>
            </StartupGate>
          </YouTubeMusicProvider>
        </ViewContextProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
};

export default memo(Ipod);
