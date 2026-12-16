import { useEffect, useRef, useState } from "react";

import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useViewContext } from "@/hooks";
import styled from "styled-components";

import Game from "./Game";

const RootContainer = styled.div`
  width: 100%;
  height: 100%;
  background: rgb(2, 0, 36);
  background: linear-gradient(
    90deg,
    rgba(2, 0, 36, 1) 0%,
    rgba(107, 173, 255, 1) 0%,
    rgba(0, 212, 255, 1) 100%
  );
  overflow: clip;
`;

const Canvas = styled.canvas`
  display: block;
  image-rendering: crisp-edges;
  object-fit: fill;
`;

const BrickGameComponent = () => {
  const { hideView } = useViewContext();
  const hideViewRef = useRef(hideView);
  hideViewRef.current = hideView;
  const gameRef = useRef<Game | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const dimensionsRef = useRef(dimensions);
  dimensionsRef.current = dimensions;
  const hasDimensions = dimensions.width > 0 && dimensions.height > 0;

  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const width = Math.floor(entry.contentRect.width);
      const height = Math.floor(entry.contentRect.height);
      setDimensions((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height }
      );
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const { width, height } = dimensionsRef.current;
    if (!hasDimensions || width === 0 || height === 0 || !canvasRef.current) {
      return;
    }
    if (gameRef.current) return;

    const context = canvasRef.current.getContext("2d");
    if (!context) return;

    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const game = new Game(width, height, () => hideViewRef.current());
    game.init();
    gameRef.current = game;

    return () => {
      game.cleanup();
      gameRef.current = null;
    };
  }, [hasDimensions, dpr]);

  useEffect(() => {
    if (!gameRef.current || !canvasRef.current) return;
    if (dimensions.width === 0 || dimensions.height === 0) return;

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gameRef.current.resize(dimensions.width, dimensions.height);
  }, [dimensions, dpr]);

  return (
    <RootContainer ref={containerRef}>
      <Canvas
        ref={canvasRef}
        id="brickBreakerCanvas"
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

export const BrickGameView = Object.assign(BrickGameComponent, {
  viewConfig: defineView({
    component: BrickGameComponent,
    type: "full",
    title: "Brick",
    preview: SplitScreenPreview.Games,
    disableLongPress: true,
  }),
});
