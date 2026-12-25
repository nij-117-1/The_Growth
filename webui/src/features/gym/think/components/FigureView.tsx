/** Draws a trainer figure with SVG in the current theme colour, with a text description. */
import { useId } from "react";
import type { Figure, Point, Tile } from "../lib/types";

const where = (points: readonly Point[]) =>
  [...points]
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .map(([x, y]) => `row ${y + 1} column ${x + 1}`)
    .join(", ");

const tileText = (t: Tile) => `${t.count} ${t.fill} ${t.shape}${t.count > 1 ? "s" : ""}`;

export function describeFigure(figure: Figure): string {
  switch (figure.type) {
    case "cells":
      return `Shape with squares at ${where(figure.cells)}`;
    case "grid":
      return `${figure.size} by ${figure.size} grid, filled at ${where(figure.marks)}`;
    case "paper":
      return `${figure.folded ? "Folded paper" : "Paper"} with holes at ${where(figure.holes)}`;
    case "tile":
      return tileText(figure.tile);
    case "matrix":
      return `3 by 3 grid. ${figure.tiles.map((t, i) => `Row ${Math.floor(i / 3) + 1} column ${(i % 3) + 1}: ${t ? tileText(t) : "missing"}`).join(". ")}`;
    case "text":
      return figure.lines.join(". ");
  }
}

function TileShapes({ tile, stripes }: { tile: Tile; stripes: string }) {
  const paint = {
    fill: tile.fill === "solid" ? "currentColor" : tile.fill === "striped" ? `url(#${stripes})` : "none",
    stroke: "currentColor",
    strokeWidth: 2,
  };
  return Array.from({ length: tile.count }, (_, i) => {
    const x = 30 + (i - (tile.count - 1) / 2) * 19;
    if (tile.shape === "circle") return <circle key={i} cx={x} cy={30} r={8} {...paint} />;
    if (tile.shape === "square") return <rect key={i} x={x - 7.5} y={22.5} width={15} height={15} {...paint} />;
    const points = tile.shape === "triangle" ? `${x},21 ${x + 9},38 ${x - 9},38` : `${x},20 ${x + 8},30 ${x},40 ${x - 8},30`;
    return <polygon key={i} points={points} {...paint} />;
  });
}

function Drawing({ figure, stripes }: { figure: Exclude<Figure, { type: "text" }>; stripes: string }) {
  switch (figure.type) {
    case "cells": {
      const width = Math.max(...figure.cells.map(([x]) => x)) + 1;
      const height = Math.max(...figure.cells.map(([, y]) => y)) + 1;
      // A fixed square frame keeps every option at the same scale.
      const side = 6;
      const dx = (side - width) / 2;
      const dy = (side - height) / 2;
      return (
        <svg viewBox={`0 0 ${side} ${side}`} className="size-28">
          {figure.cells.map(([x, y]) => (
            <rect key={`${x},${y}`} x={x + dx} y={y + dy} width={1} height={1} fill="currentColor" className="stroke-background" strokeWidth={0.08} />
          ))}
        </svg>
      );
    }
    case "grid":
    case "paper": {
      const { size } = figure;
      const points = figure.type === "grid" ? figure.marks : figure.holes;
      const area = figure.type === "paper" && figure.folded ? figure.folded : { x: 0, y: 0, width: size, height: size };
      return (
        <svg viewBox={`-0.05 -0.05 ${size + 0.1} ${size + 0.1}`} className="size-28">
          {figure.type === "paper" && figure.folded && (
            <rect x={0} y={0} width={size} height={size} fill="none" stroke="currentColor" strokeWidth={0.03} strokeDasharray="0.15" opacity={0.5} />
          )}
          <rect x={area.x} y={area.y} width={area.width} height={area.height} className="fill-muted" stroke="currentColor" strokeWidth={0.06} />
          {figure.type === "grid" &&
            Array.from({ length: size - 1 }, (_, i) => (
              <path key={i} d={`M${i + 1} 0V${size}M0 ${i + 1}H${size}`} stroke="currentColor" strokeWidth={0.03} opacity={0.4} />
            ))}
          {points.map(([x, y]) =>
            figure.type === "grid" ? (
              <rect key={`${x},${y}`} x={x + 0.08} y={y + 0.08} width={0.84} height={0.84} fill="currentColor" />
            ) : (
              <circle key={`${x},${y}`} cx={x + 0.5} cy={y + 0.5} r={0.28} fill="currentColor" />
            ),
          )}
        </svg>
      );
    }
    case "tile":
      return (
        <svg viewBox="0 0 60 60" className="size-24">
          <TileShapes tile={figure.tile} stripes={stripes} />
        </svg>
      );
    case "matrix":
      return (
        <svg viewBox="-1 -1 182 182" className="aspect-square w-full max-w-72">
          {figure.tiles.map((tile, i) => (
            <g key={i} transform={`translate(${(i % 3) * 60} ${Math.floor(i / 3) * 60})`}>
              <rect width={60} height={60} fill="none" className="stroke-border" strokeWidth={1.5} />
              {tile ? (
                <TileShapes tile={tile} stripes={stripes} />
              ) : (
                <text x={30} y={39} textAnchor="middle" fontSize={26} fill="currentColor">
                  ?
                </text>
              )}
            </g>
          ))}
        </svg>
      );
  }
}

export function FigureView({ figure }: { figure: Figure }) {
  const stripes = useId();
  if (figure.type === "text") {
    return (
      <span className="block space-y-1 text-center font-mono text-lg leading-relaxed">
        {figure.lines.map((line, i) => (
          <span key={i} className="block break-words">
            {line}
          </span>
        ))}
      </span>
    );
  }
  return (
    <span role="img" aria-label={describeFigure(figure)} className="flex w-full justify-center text-foreground">
      <span aria-hidden="true" className="contents">
        <svg width="0" height="0" className="absolute">
          <pattern id={stripes} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="2.5" height="5" fill="currentColor" />
          </pattern>
        </svg>
        <Drawing figure={figure} stripes={stripes} />
      </span>
    </span>
  );
}
