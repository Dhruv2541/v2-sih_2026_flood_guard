import React, { useEffect, useRef, useState } from 'react';
import type { CanonicalMapPrediction } from '../api/canonical';
import { getMapRiskPresentation } from '../lib/mapRegionAdapter';
import { MARKER_Z_PRIORITY } from '../lib/riskLevelConfig';

interface AssamBasinCanvas3DProps {
  predictions: CanonicalMapPrediction[];
  selectedRegionId: string | null;
  onSelectRegion: (regionId: string) => void;
  isDark: boolean;
  active: boolean;
}

const LON_MIN = 89.65;
const LON_MAX = 96.05;
const LAT_MIN = 24.1;
const LAT_MAX = 28.05;

function normalizeCoord(lon: number, lat: number): { nx: number; nz: number } {
  const nx = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * 2 - 1;
  const nz = 1 - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 2;
  return {
    nx: Math.max(-0.98, Math.min(0.98, nx)),
    nz: Math.max(-0.98, Math.min(0.98, nz)),
  };
}

function basinElevation(nx: number, nz: number): number {
  const valleyCenter = -0.18 + nx * 0.14 + Math.sin(nx * 2.4) * 0.08;
  const distFromChannel = Math.abs(nz - valleyCenter);
  const valleyRise = Math.pow(Math.min(1.4, distFromChannel * 1.15), 1.75) * 0.54;
  const northFoothills = nz < -0.35 ? Math.pow((-0.35 - nz) * 1.5, 1.4) * 0.48 : 0;
  const barakTrough =
    nx > 0.05 && nz > 0.45 ? -0.15 * Math.exp(-Math.pow((nz - 0.65) * 4, 2)) : 0;
  const ridgeHarmonic =
    0.048 * Math.sin(nx * 5.2 + nz * 3.1) + 0.026 * Math.cos(nx * 8.4 - nz * 4.5);

  return Math.max(0.02, valleyRise + northFoothills + barakTrough + ridgeHarmonic);
}

/**
 * Lazy-loaded, zero-dependency projected 3D Assam Topographic & Hydrological Showcase.
 * Renders oceanic bathymetric wireframe relief, Brahmaputra/Barak flow streams,
 * atmospheric rain depth, and interactive hovered/clickable backend circle nodes.
 */
export const AssamBasinCanvas3D: React.FC<AssamBasinCanvas3DProps> = ({
  predictions,
  selectedRegionId,
  onSelectRegion,
  isDark,
  active,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ targetX: 0, targetY: 0, x: 0, y: 0, px: -1, py: -1 });
  const projectedNodesRef = useRef<
    Array<{ pred: CanonicalMapPrediction; sx: number; sy: number; r: number }>
  >([]);
  const isVisibleRef = useRef(true);
  const [hoveredNode, setHoveredNode] = useState<{
    pred: CanonicalMapPrediction;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = 0;

    const particles = Array.from({ length: 42 }, (_, i) => ({
      t: (i / 42) % 1,
      speed: 0.042 + (i % 6) * 0.007,
      offset: ((i * 37) % 100) / 100 - 0.5,
      kind: i % 3 === 0 ? 'rain' : 'flow',
      rx: ((i * 53) % 100) / 50 - 1,
      rz: ((i * 71) % 100) / 50 - 1,
      ry: ((i * 29) % 100) / 100,
    }));

    const cols = 26;
    const rows = 16;

    const project = (
      nx: number,
      ny: number,
      nz: number,
      w: number,
      h: number,
      yaw: number,
      pitch: number,
    ) => {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const x1 = nx * cosY - nz * sinY;
      const z1 = nx * sinY + nz * cosY;

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const y2 = ny * cosP - z1 * sinP;
      const z2 = ny * sinP + z1 * cosP;

      const camDist = 3.1;
      const scale = camDist / (camDist + z2);
      const sx = w * 0.5 + x1 * w * 0.4 * scale;
      const sy = h * 0.56 - y2 * h * 0.56 * scale;
      return { sx, sy, scale, depth: z2 };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let lastFrame = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;

      if (active && isVisibleRef.current) {
        time += dt;
      }

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (!w || !h) {
        if (active) rafId = requestAnimationFrame(draw);
        return;
      }

      pointerRef.current.x += (pointerRef.current.targetX - pointerRef.current.x) * 0.08;
      pointerRef.current.y += (pointerRef.current.targetY - pointerRef.current.y) * 0.08;

      const yaw = -0.28 + pointerRef.current.x * 0.1 + Math.sin(time * 0.25) * 0.025;
      const pitch = 0.6 + pointerRef.current.y * 0.05;

      ctx.clearRect(0, 0, w, h);

      // 1. Oceanic Atmospheric Horizon Wash
      const grad = ctx.createRadialGradient(w * 0.52, h * 0.58, 12, w * 0.52, h * 0.58, w * 0.55);
      if (isDark) {
        grad.addColorStop(0, 'rgba(37, 99, 235, 0.18)');
        grad.addColorStop(0.55, 'rgba(14, 165, 233, 0.07)');
        grad.addColorStop(1, 'rgba(5, 12, 26, 0)');
      } else {
        grad.addColorStop(0, 'rgba(37, 99, 235, 0.12)');
        grad.addColorStop(0.55, 'rgba(14, 165, 233, 0.05)');
        grad.addColorStop(1, 'rgba(243, 247, 252, 0)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // 2. Projected 3D Topographic Wireframe Grid
      const gridStroke = isDark ? 'rgba(96, 165, 250, 0.16)' : 'rgba(29, 78, 216, 0.15)';
      const ridgeStroke = isDark ? 'rgba(56, 189, 248, 0.3)' : 'rgba(3, 105, 161, 0.26)';

      ctx.lineWidth = 1;

      for (let r = 0; r <= rows; r++) {
        const nz = (r / rows) * 2 - 1;
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const nx = (c / cols) * 2 - 1;
          const ny = basinElevation(nx, nz) - 0.18;
          const p = project(nx, ny, nz, w, h, yaw, pitch);
          if (c === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = r % 4 === 0 ? ridgeStroke : gridStroke;
        ctx.stroke();
      }

      for (let c = 0; c <= cols; c += 2) {
        const nx = (c / cols) * 2 - 1;
        ctx.beginPath();
        for (let r = 0; r <= rows; r++) {
          const nz = (r / rows) * 2 - 1;
          const ny = basinElevation(nx, nz) - 0.18;
          const p = project(nx, ny, nz, w, h, yaw, pitch);
          if (r === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        }
        ctx.strokeStyle = gridStroke;
        ctx.stroke();
      }

      // 3. Brahmaputra Main Channel + Barak Tributary Corridor
      const drawRiver = (points: Array<{ nx: number; ny: number; nz: number }>, width: number, alpha: number) => {
        ctx.beginPath();
        points.forEach((pt, idx) => {
          const p = project(pt.nx, pt.ny, pt.nz, w, h, yaw, pitch);
          if (idx === 0) ctx.moveTo(p.sx, p.sy);
          else ctx.lineTo(p.sx, p.sy);
        });
        ctx.strokeStyle = isDark
          ? `rgba(56, 189, 248, ${alpha})`
          : `rgba(2, 132, 199, ${alpha})`;
        ctx.lineWidth = width;
        ctx.stroke();
      };

      const brahmaputra: Array<{ nx: number; ny: number; nz: number }> = [];
      for (let i = 0; i <= 36; i++) {
        const nx = (i / 36) * 1.9 - 0.95;
        const nz = -0.18 + nx * 0.14 + Math.sin(nx * 2.4) * 0.08;
        const ny = basinElevation(nx, nz) - 0.175;
        brahmaputra.push({ nx, ny, nz });
      }
      drawRiver(brahmaputra, 5.5, 0.2);
      drawRiver(brahmaputra, 2.4, 0.85);

      const barak: Array<{ nx: number; ny: number; nz: number }> = [];
      for (let i = 0; i <= 18; i++) {
        const nx = 0.05 + (i / 18) * 0.65;
        const nz = 0.62 + Math.sin(nx * 3.5) * 0.07;
        const ny = basinElevation(nx, nz) - 0.17;
        barak.push({ nx, ny, nz });
      }
      drawRiver(barak, 1.8, 0.65);

      // 4. Hydrological Flow & Atmospheric Precipitation Particles
      particles.forEach((pt) => {
        if (pt.kind === 'flow') {
          const progress = (pt.t + time * pt.speed) % 1;
          const nx = 0.92 - progress * 1.84;
          const nz = -0.18 + nx * 0.14 + Math.sin(nx * 2.4) * 0.08 + pt.offset * 0.07;
          const ny = basinElevation(nx, nz) - 0.165;
          const p = project(nx, ny, nz, w, h, yaw, pitch);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 2.0 * p.scale, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? 'rgba(125, 211, 252, 0.72)' : 'rgba(3, 105, 161, 0.62)';
          ctx.fill();
        } else {
          const dropY = 0.9 - ((pt.ry + time * pt.speed * 3.0) % 1) * 1.0;
          const pTop = project(pt.rx, dropY + 0.09, pt.rz, w, h, yaw, pitch);
          const pBot = project(pt.rx, dropY, pt.rz, w, h, yaw, pitch);
          ctx.beginPath();
          ctx.moveTo(pTop.sx, pTop.sy);
          ctx.lineTo(pBot.sx, pBot.sy);
          ctx.strokeStyle = isDark ? 'rgba(147, 197, 253, 0.24)' : 'rgba(29, 78, 216, 0.2)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });

      // 5. Real Backend Circle Nodes Mapped onto the 3D Basin Surface
      const nodes: Array<{ pred: CanonicalMapPrediction; sx: number; sy: number; r: number }> = [];
      const sorted = [...predictions].sort((a, b) => {
        if (a.region_id === selectedRegionId) return 1;
        if (b.region_id === selectedRegionId) return -1;
        const pA = MARKER_Z_PRIORITY[a.risk_level] ?? 0;
        const pB = MARKER_Z_PRIORITY[b.risk_level] ?? 0;
        if (pA !== pB) return pA - pB;
        return (a.flood_probability ?? -1) - (b.flood_probability ?? -1);
      });

      sorted.forEach((pred) => {
        const [lon, lat] = pred.coordinates;
        const { nx, nz } = normalizeCoord(lon, lat);
        const nyBase = basinElevation(nx, nz) - 0.17;
        const isSelected = pred.region_id === selectedRegionId;
        const isElevated =
          pred.has_prediction && (pred.risk_level === 'HIGH' || pred.risk_level === 'CRITICAL');
        const stemHeight = isSelected ? 0.22 : isElevated ? 0.12 : pred.has_prediction ? 0.05 : 0.018;

        const baseProj = project(nx, nyBase, nz, w, h, yaw, pitch);
        const topProj = project(nx, nyBase + stemHeight, nz, w, h, yaw, pitch);
        const pres = getMapRiskPresentation(pred.risk_level, pred.has_prediction, isDark);

        if (isSelected || isElevated) {
          ctx.beginPath();
          ctx.moveTo(baseProj.sx, baseProj.sy);
          ctx.lineTo(topProj.sx, topProj.sy);
          ctx.strokeStyle = pres.color;
          ctx.lineWidth = isSelected ? 2.2 : 1.3;
          ctx.stroke();
        }

        const radius = isSelected ? 6 : isElevated ? 4.2 : pred.has_prediction ? 2.8 : 2.1;
        if (isSelected) {
          ctx.beginPath();
          ctx.arc(topProj.sx, topProj.sy, 11.5, 0, Math.PI * 2);
          ctx.strokeStyle = isDark ? 'rgba(96, 165, 250, 0.85)' : 'rgba(29, 78, 216, 0.75)';
          ctx.lineWidth = 1.75;
          ctx.stroke();
        }

        ctx.save();
        ctx.globalAlpha = isSelected ? 1 : pres.fillOpacity;
        ctx.beginPath();
        ctx.arc(topProj.sx, topProj.sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = pres.color;
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = pres.strokeColor;
        ctx.stroke();
        ctx.restore();

        nodes.push({ pred, sx: topProj.sx, sy: topProj.sy, r: radius + 8 });
      });

      projectedNodesRef.current = nodes;

      if (active) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [predictions, selectedRegionId, isDark, active]);

  const findClosestNode = (cx: number, cy: number) => {
    let closest: { pred: CanonicalMapPrediction; sx: number; sy: number; dist: number } | null = null;
    for (const node of projectedNodesRef.current) {
      const dist = Math.hypot(node.sx - cx, node.sy - cy);
      if (dist <= node.r && (!closest || dist < closest.dist)) {
        closest = { pred: node.pred, sx: node.sx, sy: node.sy, dist };
      }
    }
    return closest;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    pointerRef.current.targetX = (cx / rect.width) * 2 - 1;
    pointerRef.current.targetY = (cy / rect.height) * 2 - 1;
    const hit = findClosestNode(cx, cy);
    setHoveredNode(hit ? { pred: hit.pred, x: hit.sx, y: hit.sy } : null);
  };

  const handlePointerLeave = () => {
    pointerRef.current.targetX = 0;
    pointerRef.current.targetY = 0;
    setHoveredNode(null);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const hit = findClosestNode(e.clientX - rect.left, e.clientY - rect.top);
    if (hit) {
      onSelectRegion(hit.pred.region_id);
    }
  };

  const hoveredPres = hoveredNode
    ? getMapRiskPresentation(hoveredNode.pred.risk_level, hoveredNode.pred.has_prediction, isDark)
    : null;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full h-full"
    >
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className={`w-full h-full block ${hoveredNode ? 'cursor-pointer' : 'cursor-grab'}`}
        aria-label="Interactive 3D Assam river basin relief displaying monitored revenue circles"
      />

      {hoveredNode && hoveredPres && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 shadow-lg text-xs"
          style={{
            left: `${Math.max(84, hoveredNode.x)}px`,
            top: `${Math.max(56, hoveredNode.y - 12)}px`,
          }}
        >
          <div className="font-heading font-bold text-[var(--text-primary)] whitespace-nowrap">
            {hoveredNode.pred.region_name}
          </div>
          <div className="flex items-center gap-2 mt-0.5 whitespace-nowrap">
            <span className="text-[var(--text-muted)]">{hoveredNode.pred.district}</span>
            <span className="font-mono font-semibold" style={{ color: hoveredPres.badgeText }}>
              {hoveredNode.pred.has_prediction && hoveredNode.pred.flood_probability !== null
                ? `${hoveredPres.shortLabel} ${(hoveredNode.pred.flood_probability * 100).toFixed(1)}%`
                : 'No data'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
