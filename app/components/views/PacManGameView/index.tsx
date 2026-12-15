import { useEffect, useRef, useState } from "react";

import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useViewContext } from "@/hooks";
import styled from "styled-components";

import Game from "./Game";

const RootContainer = styled.div`
  width: 100%;
  height: 100%;
  background: #080b14;
  overflow: clip;
`;

const Canvas = styled.canvas`
  display: block;
  image-rendering: crisp-edges;
  object-fit: fill;
`;

const PacManGameComponent = () => {
  const { hideView } = useViewContext();
  const hideViewRef = useRef(hideView);
  hideViewRef.current = hideView;
  const gameRef = useRef<Game | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

  useEffect(() => {
    if (!containerRef.current) return;
    setDimensions({
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
    });
  }, []);

  useEffect(() => {
    if (
      dimensions.width === 0 ||
      dimensions.height === 0 ||
      !canvasRef.current
    ) {
      return;
    }

    const context = canvasRef.current.getContext("2d");
    if (!context) return;

    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const game = new Game(dimensions.width, dimensions.height, () =>
      hideViewRef.current()
    );
    game.init();
    gameRef.current = game;

    return () => {
      game.cleanup();
      gameRef.current = null;
    };
  }, [dimensions, dpr]);

  return (
    <RootContainer ref={containerRef}>
      <Canvas
        ref={canvasRef}
        id="pacManCanvas"
        width={dimensions.width * dpr}
        height={dimensions.height * dpr}
        style={{
          width: `${dimensions.width}px`,
          height: `${dimensions.height}px`,
        }}
      >
        <p>Your browser does not support this feature</p>
      </Canvas>
    </RootContainer>
  );
};

export const PacManGameView = Object.assign(PacManGameComponent, {
  viewConfig: defineView({
    component: PacManGameComponent,
    type: "full",
    title: "Pac-Man",
    preview: SplitScreenPreview.Games,
    disableLongPress: true,
  }),
});
