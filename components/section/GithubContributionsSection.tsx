"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowUpRight } from "lucide-react";
import { useTheme } from "../ui/ThemeProvider";
import type {
  ContributionDay,
  ContributionsPayload,
} from "@/app/api/github-contributions/route";

const YEAR_OPTIONS = [
  { id: "last", label: "Last" },
  { id: "2026", label: "2026" },
  { id: "2025", label: "2025" },
  { id: "2024", label: "2024" },
] as const;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Clean GitHub green palettes with 3-face shading (top, left, right) for 3D prisms
const DARK_PALETTE = [
  { top: "#171A1F", left: "#111318", right: "#0C0E12" }, // level 0
  { top: "#0E4429", left: "#0A341F", right: "#072616" }, // level 1
  { top: "#006D32", left: "#005527", right: "#00401D" }, // level 2
  { top: "#26A641", left: "#1D8232", right: "#156325" }, // level 3
  { top: "#39D353", left: "#28A73E", right: "#1E822F" }, // level 4
];

const LIGHT_PALETTE = [
  { top: "#E5E3DC", left: "#D7D4CB", right: "#C9C5BB" }, // level 0
  { top: "#9BE9A8", left: "#7ED98F", right: "#63C776" }, // level 1
  { top: "#40C463", left: "#31A650", right: "#268A40" }, // level 2
  { top: "#30A14E", left: "#24823D", right: "#1B662F" }, // level 3
  { top: "#216E39", left: "#18552B", right: "#114020" }, // level 4
];

interface GridCell {
  week: number;
  dayOfWeek: number;
  day: ContributionDay;
  heightRatio: number;
}

interface ProjectedHit {
  index: number;
  cell: GridCell;
  cx: number;
  cy: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function formatDateLabel(iso: string): string {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  return `${MONTHS[(m - 1) % 12]} ${d}, ${y}`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export default function GithubContributionsSection({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [selectedYear, setSelectedYear] = useState<string>("last");
  const [shouldFetch, setShouldFetch] = useState(false);
  const [data, setData] = useState<ContributionsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    date: string;
    count: number;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const is3DRef = useRef(false);
  const morphRef = useRef({ value: 0 });
  const yawRef = useRef({ value: 0 });

  const hoveredIdxRef = useRef<number>(-1);
  const hoverAnimsRef = useRef<Float32Array>(new Float32Array(400));
  const hitListRef = useRef<ProjectedHit[]>([]);
  const rafIdRef = useRef<number | null>(null);
  const morphTweenRef = useRef<gsap.core.Tween | null>(null);
  const yawTweenRef = useRef<gsap.core.Tween | null>(null);

  const handleYearChange = (yearId: string) => {
    if (yearId === selectedYear) return;
    setSelectedYear(yearId);
    setLoading(true);
    setError(null);
    setTooltip(null);
  };

  // Defer GitHub API fetch & Canvas 2D draw until user scrolls near the graph
  useEffect(() => {
    const el = stageRef.current;
    if (!el || shouldFetch) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShouldFetch(true);
          io.disconnect();
        }
      },
      { rootMargin: "320px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldFetch]);

  useEffect(() => {
    if (!shouldFetch) return;
    let cancelled = false;

    fetch(`/api/github-contributions?year=${encodeURIComponent(selectedYear)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ContributionsPayload>;
      })
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        setLoading(false);
        setError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Unable to sync GitHub activity.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedYear, shouldFetch]);

  const { cells, totalWeeks, monthLabels } = useMemo(() => {
    const days = data?.days ?? [];
    if (days.length === 0) {
      return {
        cells: [] as GridCell[],
        totalWeeks: 53,
        monthLabels: [] as { week: number; label: string }[],
      };
    }

    const firstParts = days[0].date.split("-").map(Number);
    const startWeekday = new Date(
      Date.UTC(firstParts[0], firstParts[1] - 1, firstParts[2])
    ).getUTCDay();

    let maxCount = 1;
    for (const d of days) {
      if (d.count > maxCount) maxCount = d.count;
    }

    const built: GridCell[] = [];
    const months: { week: number; label: string }[] = [];
    let lastMonth = -1;

    days.forEach((day, idx) => {
      const slot = startWeekday + idx;
      const week = Math.floor(slot / 7);
      const dayOfWeek = slot % 7;

      const m = Number(day.date.slice(5, 7)) - 1;
      if (m !== lastMonth && dayOfWeek <= 3) {
        if (months.length === 0 || week - months[months.length - 1].week >= 3) {
          months.push({ week, label: MONTHS[m] });
        }
        lastMonth = m;
      }

      const ratio =
        day.count <= 0
          ? 0
          : Math.min(1, Math.pow(day.count / Math.max(maxCount, 6), 0.72));

      built.push({ week, dayOfWeek, day, heightRatio: ratio });
    });

    const weeks = built.length > 0 ? built[built.length - 1].week + 1 : 53;
    return { cells: built, totalWeeks: weeks, monthLabels: months };
  }, [data]);

  useEffect(() => {
    hoverAnimsRef.current = new Float32Array(Math.max(cells.length, 1));
    hoveredIdxRef.current = -1;
  }, [cells]);

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    if (cells.length === 0) {
      ctx.restore();
      return;
    }

    const isVertical = width < 560;
    const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
    const morph = morphRef.current.value;
    const yaw = yawRef.current.value;
    const hoverAnims = hoverAnimsRef.current;
    const hoveredIdx = hoveredIdxRef.current;

    const colsCount = isVertical ? 7 : totalWeeks;
    const rowsCount = isVertical ? totalWeeks : 7;

    let step2D: number;
    let gap2D: number;
    let size2D: number;
    let originX2D: number;
    let originY2D: number;

    if (isVertical) {
      const topLabelSpace = 22;
      const bottomPad = 6;
      const leftMonthSpace = 32;
      const usableH = Math.max(200, height - topLabelSpace - bottomPad);
      const usableW = Math.max(120, width - leftMonthSpace - 8);
      step2D = Math.min(usableH / rowsCount, usableW / colsCount, 24);
      gap2D = Math.max(2.2, Math.min(3.5, step2D * 0.22));
      size2D = Math.max(6, step2D - gap2D);

      const gridW = colsCount * step2D - gap2D;
      const gridH = rowsCount * step2D - gap2D;
      originX2D = leftMonthSpace + (width - leftMonthSpace - gridW) / 2;
      originY2D = topLabelSpace + (height - topLabelSpace - bottomPad - gridH) / 2;
    } else {
      const leftLabelSpace = 28;
      const topLabelSpace = 20;
      const usableW = Math.max(200, width - leftLabelSpace);
      const usableH = Math.max(100, height - topLabelSpace - 6);
      step2D = Math.min(22, usableW / colsCount, usableH / rowsCount);
      gap2D = Math.max(2.6, Math.min(4, step2D * 0.21));
      size2D = Math.max(6, step2D - gap2D);

      const gridW = colsCount * step2D - gap2D;
      const gridH = rowsCount * step2D - gap2D;
      originX2D = leftLabelSpace + (width - leftLabelSpace - gridW) / 2;
      originY2D = topLabelSpace + (height - topLabelSpace - gridH) / 2;
    }

    // Minimalist axis labels
    if (morph < 0.85) {
      const labelAlpha = Math.max(0, 1 - morph * 1.45);
      ctx.save();
      ctx.globalAlpha = labelAlpha;
      ctx.font = `10px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = isDark
        ? "rgba(255,255,255,0.38)"
        : "rgba(17,17,17,0.42)";

      if (isVertical) {
        const shortDays = ["S", "M", "T", "W", "T", "F", "S"];
        ctx.textAlign = "center";
        for (let d = 0; d < 7; d++) {
          ctx.fillText(
            shortDays[d],
            originX2D + d * step2D + size2D / 2,
            originY2D - 8
          );
        }
        ctx.textAlign = "right";
        for (const m of monthLabels) {
          ctx.fillText(
            m.label,
            originX2D - 8,
            originY2D + m.week * step2D + size2D * 0.8
          );
        }
      } else {
        ctx.textAlign = "left";
        for (const m of monthLabels) {
          ctx.fillText(m.label, originX2D + m.week * step2D, originY2D - 8);
        }
        const dayLabels: Array<[number, string]> = [
          [1, "Mon"],
          [3, "Wed"],
          [5, "Fri"],
        ];
        ctx.textAlign = "right";
        for (const [row, lbl] of dayLabels) {
          ctx.fillText(
            lbl,
            originX2D - 8,
            originY2D + row * step2D + size2D * 0.78
          );
        }
      }
      ctx.restore();
    }

    // 3D Orthographic Isometric projection — auto-fitted to both width & height so it never clips
    const pitch = (isVertical ? 0.54 : 0.58) * morph;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const centerCol = (colsCount - 1) / 2;
    const centerRow = (rowsCount - 1) / 2;

    const maxBarHeight = isVertical
      ? Math.min(44, Math.max(24, width * 0.13))
      : Math.min(68, Math.max(38, height * 0.24));

    const spanX =
      ((colsCount + 1) / 2) * Math.abs(cosY) +
      ((rowsCount + 1) / 2) * Math.abs(sinY);
    const spanY =
      (((colsCount + 1) / 2) * Math.abs(sinY) +
        ((rowsCount + 1) / 2) * Math.abs(cosY)) *
      Math.max(sinP, 0.001);

    const availHalfW = Math.max(40, (width - 24) / 2);
    const availHalfH = Math.max(40, (height - maxBarHeight * cosP - 28) / 2);
    const unit3D = Math.min(
      availHalfW / Math.max(spanX, 1),
      availHalfH / Math.max(spanY, 1),
      isVertical ? 14 : 16.5
    );

    const centerX3D = width / 2;
    const centerY3D = (height + maxBarHeight * cosP * 0.55) / 2;

    const project3D = (gx: number, gy: number, gz: number) => {
      const rx = gx * cosY - gy * sinY;
      const ry = gx * sinY + gy * cosY;
      const sx = centerX3D + rx * unit3D;
      const sy = centerY3D + ry * unit3D * sinP - gz * cosP;
      return { x: sx, y: sy, depth: ry };
    };

    const hits: ProjectedHit[] = [];

    if (morph <= 0.002) {
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const col = isVertical ? cell.dayOfWeek : cell.week;
        const row = isVertical ? cell.week : cell.dayOfWeek;
        const boost = hoverAnims[i] || 0;

        const baseX = originX2D + col * step2D;
        const baseY = originY2D + row * step2D;

        const scale = 1 + boost * 0.24;
        const w = size2D * scale;
        const h = size2D * scale;
        const x = baseX - (w - size2D) / 2;
        const y = baseY - (h - size2D) / 2 - boost * 2;

        const colors = palette[cell.day.level];
        roundRectPath(ctx, x, y, w, h, Math.max(1.8, size2D * 0.2));
        ctx.fillStyle = colors.top;
        ctx.fill();

        if (boost > 0.05) {
          ctx.strokeStyle = isDark
            ? `rgba(255,255,255,${(0.75 * boost).toFixed(2)})`
            : `rgba(17,17,17,${(0.65 * boost).toFixed(2)})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        hits.push({
          index: i,
          cell,
          cx: baseX + size2D / 2,
          cy: baseY,
          minX: baseX - gap2D / 2,
          maxX: baseX + size2D + gap2D / 2,
          minY: baseY - gap2D / 2,
          maxY: baseY + size2D + gap2D / 2,
        });
      }
    } else {
      const order: Array<{ index: number; depth: number }> = new Array(
        cells.length
      );
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const col = isVertical ? cell.dayOfWeek : cell.week;
        const row = isVertical ? cell.week : cell.dayOfWeek;
        const gx = col - centerCol;
        const gy = row - centerRow;
        order[i] = { index: i, depth: gx * sinY + gy * cosY };
      }
      order.sort((a, b) => a.depth - b.depth);

      const half = 0.4;

      for (let k = 0; k < order.length; k++) {
        const idx = order[k].index;
        const cell = cells[idx];
        const col = isVertical ? cell.dayOfWeek : cell.week;
        const row = isVertical ? cell.week : cell.dayOfWeek;
        const boost = hoverAnims[idx] || 0;
        const colors = palette[cell.day.level];

        const flatX = originX2D + col * step2D + size2D / 2;
        const flatY = originY2D + row * step2D + size2D / 2;

        const baseH =
          cell.day.count <= 0
            ? 2.2 * morph
            : (6 + cell.heightRatio * maxBarHeight) * morph;
        const barH = baseH + boost * (cell.day.count > 0 ? 11 : 5) * morph;

        const gx = col - centerCol;
        const gy = row - centerRow;

        const b0 = project3D(gx - half, gy - half, 0);
        const b1 = project3D(gx + half, gy - half, 0);
        const b2 = project3D(gx + half, gy + half, 0);
        const b3 = project3D(gx - half, gy + half, 0);

        const t0 = project3D(gx - half, gy - half, barH);
        const t1 = project3D(gx + half, gy - half, barH);
        const t2 = project3D(gx + half, gy + half, barH);
        const t3 = project3D(gx - half, gy + half, barH);

        const blendPt = (
          p3: { x: number; y: number },
          dx2D: number,
          dy2D: number
        ) => ({
          x: flatX + dx2D * (1 - morph) + (p3.x - flatX) * morph,
          y: flatY + dy2D * (1 - morph) + (p3.y - flatY) * morph,
        });

        const h2 = size2D / 2;
        const B0 = blendPt(b0, -h2, -h2);
        const B1 = blendPt(b1, h2, -h2);
        const B2 = blendPt(b2, h2, h2);
        const B3 = blendPt(b3, -h2, h2);

        const T0 = blendPt(t0, -h2, -h2);
        const T1 = blendPt(t1, h2, -h2);
        const T2 = blendPt(t2, h2, h2);
        const T3 = blendPt(t3, -h2, h2);

        const drawFace = (
          pA: { x: number; y: number },
          pB: { x: number; y: number },
          pC: { x: number; y: number },
          pD: { x: number; y: number },
          fill: string
        ) => {
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.lineTo(pC.x, pC.y);
          ctx.lineTo(pD.x, pD.y);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        };

        if (cosY >= -0.001) {
          drawFace(B3, B2, T2, T3, colors.left);
        } else {
          drawFace(B0, B1, T1, T0, colors.left);
        }

        if (sinY >= -0.001) {
          drawFace(B1, B2, T2, T1, colors.right);
        } else {
          drawFace(B0, B3, T3, T0, colors.right);
        }

        drawFace(T0, T1, T2, T3, colors.top);

        if (boost > 0.04) {
          ctx.beginPath();
          ctx.moveTo(T0.x, T0.y);
          ctx.lineTo(T1.x, T1.y);
          ctx.lineTo(T2.x, T2.y);
          ctx.lineTo(T3.x, T3.y);
          ctx.closePath();
          ctx.fillStyle = `rgba(255,255,255,${(0.28 * boost).toFixed(2)})`;
          ctx.fill();
          ctx.strokeStyle = isDark
            ? `rgba(255,255,255,${(0.85 * boost).toFixed(2)})`
            : `rgba(17,17,17,${(0.7 * boost).toFixed(2)})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }

        const xs = [B0.x, B1.x, B2.x, B3.x, T0.x, T1.x, T2.x, T3.x];
        const ys = [B0.y, B1.y, B2.y, B3.y, T0.y, T1.y, T2.y, T3.y];
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);

        hits.push({
          index: idx,
          cell,
          cx: (T0.x + T1.x + T2.x + T3.x) / 4,
          cy: minY,
          minX,
          maxX,
          minY,
          maxY,
        });
      }
    }

    hitListRef.current = hits;

    if (hoveredIdx >= 0) {
      const match = hits.find((h) => h.index === hoveredIdx);
      if (match) {
        setTooltip((prev) =>
          prev &&
          prev.date === match.cell.day.date &&
          Math.abs(prev.x - match.cx) < 1 &&
          Math.abs(prev.y - match.cy) < 1
            ? prev
            : {
                x: match.cx,
                y: match.cy,
                date: match.cell.day.date,
                count: match.cell.day.count,
              }
        );
      }
    }

    ctx.restore();
  }, [cells, isDark, monthLabels, totalWeeks]);

  const ensureLoop = useCallback(() => {
    if (rafIdRef.current !== null) return;

    const tick = () => {
      let needsMore = false;
      const anims = hoverAnimsRef.current;
      const hovered = hoveredIdxRef.current;

      for (let i = 0; i < cells.length; i++) {
        const target = i === hovered ? 1 : 0;
        const diff = target - anims[i];
        if (Math.abs(diff) > 0.01) {
          anims[i] += diff * 0.22;
          needsMore = true;
        } else {
          anims[i] = target;
        }
      }

      renderFrame();

      if (needsMore || morphTweenRef.current?.isActive()) {
        rafIdRef.current = requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
      }
    };

    rafIdRef.current = requestAnimationFrame(tick);
  }, [cells.length, renderFrame]);

  useEffect(() => {
    renderFrame();
    const stage = stageRef.current;
    if (!stage) return;

    const ro = new ResizeObserver(() => {
      renderFrame();
    });
    ro.observe(stage);

    return () => {
      ro.disconnect();
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [renderFrame]);

  useEffect(() => {
    return () => {
      morphTweenRef.current?.kill();
      yawTweenRef.current?.kill();
    };
  }, []);

  const toggle3D = useCallback(() => {
    const next3D = !is3DRef.current;
    is3DRef.current = next3D;

    morphTweenRef.current?.kill();
    yawTweenRef.current?.kill();

    const targetYaw = -0.44;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      morphRef.current.value = next3D ? 1 : 0;
      yawRef.current.value = next3D ? targetYaw : 0;
      renderFrame();
      return;
    }

    morphTweenRef.current = gsap.to(morphRef.current, {
      value: next3D ? 1 : 0,
      duration: 0.72,
      ease: "power3.inOut",
      onUpdate: renderFrame,
    });

    yawTweenRef.current = gsap.to(yawRef.current, {
      value: next3D ? targetYaw : 0,
      duration: 0.72,
      ease: "power3.inOut",
      onUpdate: renderFrame,
    });
  }, [renderFrame]);

  const findHitAt = useCallback((localX: number, localY: number) => {
    const hits = hitListRef.current;
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if (
        localX >= h.minX &&
        localX <= h.maxX &&
        localY >= h.minY &&
        localY <= h.maxY
      ) {
        return h;
      }
    }
    return null;
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    const hit = findHitAt(localX, localY);
    const nextIdx = hit ? hit.index : -1;
    if (nextIdx !== hoveredIdxRef.current) {
      hoveredIdxRef.current = nextIdx;
      if (hit) {
        setTooltip({
          x: hit.cx,
          y: hit.cy,
          date: hit.cell.day.date,
          count: hit.cell.day.count,
        });
      } else {
        setTooltip(null);
      }
      ensureLoop();
    }
  };

  const handlePointerLeave = () => {
    if (hoveredIdxRef.current !== -1) {
      hoveredIdxRef.current = -1;
      setTooltip(null);
      ensureLoop();
    }
  };

  const legendPalette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  const yearHeadline =
    selectedYear === "last" ? "in the last year" : `in ${selectedYear}`;

  const content = (
    <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-10">
      <div className="border-t border-black/[0.08] pt-10 lg:pt-12 dark:border-white/[0.08]">
        {/* Minimalist Header Row */}
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <a
              href="https://github.com/Adlianto"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-neutral-500 transition-colors hover:text-[#111111] dark:text-white/40 dark:hover:text-white"
            >
              <span>GitHub · @Adlianto</span>
              <ArrowUpRight
                className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>

            <h2 className="mt-1.5 text-[clamp(1.35rem,2.2vw,1.8rem)] font-semibold leading-tight tracking-[-0.035em]">
              {loading && !data ? (
                <span className="opacity-45">Syncing contributions…</span>
              ) : (
                <>
                  <span className="font-medium tabular-nums">
                    {data?.total ?? 0}
                  </span>{" "}
                  contributions{" "}
                  <span className="text-neutral-500 dark:text-white/40">
                    {yearHeadline}
                  </span>
                </>
              )}
            </h2>
          </div>

          {/* Minimalist Typographic Year Tabs (underline indicator, zero boxy chrome) */}
          <div
            role="tablist"
            aria-label="Contribution year"
            className="flex items-center gap-5 border-b border-black/[0.07] pb-1.5 sm:border-none sm:pb-0 dark:border-white/[0.07]"
          >
            {YEAR_OPTIONS.map((opt) => {
              const active = selectedYear === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleYearChange(opt.id)}
                  className={`relative cursor-pointer pb-1 font-mono text-[11px] tracking-[0.04em] transition-colors ${
                    active
                      ? "text-[#111111] dark:text-white"
                      : "text-neutral-400 hover:text-[#111111] dark:text-white/35 dark:hover:text-white/75"
                  }`}
                >
                  {opt.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#111111] dark:bg-white" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Frameless Minimalist Contribution Stage */}
        <div
          ref={stageRef}
          className="relative h-[620px] w-full select-none sm:h-[290px] lg:h-[320px]"
        >
          {error && !data ? (
            <div className="flex h-full items-center justify-center font-mono text-[12px] text-neutral-500 dark:text-white/40">
              {error}
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              onClick={toggle3D}
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
              aria-label="Interactive GitHub contributions graph"
              className="block h-full w-full cursor-pointer"
            />
          )}

          {/* Minimal Floating Tooltip */}
          {tooltip && (
            <div
              style={{
                left: `${tooltip.x}px`,
                top: `${Math.max(12, tooltip.y - 10)}px`,
              }}
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-[#111111] px-2.5 py-1 font-mono text-[10.5px] text-white shadow-md dark:bg-[#F3F2EE] dark:text-[#111111]"
            >
              <span className="font-medium tabular-nums">
                {tooltip.count} {tooltip.count === 1 ? "commit" : "commits"}
              </span>
              <span className="mx-1.5 opacity-40">·</span>
              <span className="opacity-75">
                {formatDateLabel(tooltip.date)}
              </span>
            </div>
          )}
        </div>

        {/* Subtle Bottom Meta: Inline Stats + Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[10.5px] text-neutral-500 dark:text-white/40">
          <div className="flex items-center gap-4">
            <span>
              Streak{" "}
              <strong className="font-normal text-[#111111] tabular-nums dark:text-white/80">
                {data?.longestStreak ?? 0}d
              </strong>
            </span>
            <span className="opacity-30">/</span>
            <span>
              Peak{" "}
              <strong className="font-normal text-[#111111] tabular-nums dark:text-white/80">
                {data?.bestDay?.count ?? 0}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span>Less</span>
            {legendPalette.map((swatch, idx) => (
              <span
                key={idx}
                className="inline-block h-2 w-2 rounded-[2px]"
                style={{ backgroundColor: swatch.top }}
              />
            ))}
            <span>More</span>
          </div>
        </div>

        {/* Minimalist Language Telemetry Bar */}
        {data && data.languages && data.languages.length > 0 && (
          <div className="mt-7 pt-6 border-t border-black/[0.06] dark:border-white/[0.06]">
            {/* Hairline Segmented Bar */}
            <div className="flex h-[4px] w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.06]">
              {data.languages.map((lang) => (
                <div
                  key={lang.name}
                  style={{
                    width: `${lang.percentage}%`,
                    backgroundColor: lang.color,
                  }}
                  title={`${lang.name}${
                    lang.framework ? ` · ${lang.framework}` : ""
                  }: ${lang.percentage}%`}
                  className="h-full transition-all duration-500"
                />
              ))}
            </div>

            {/* Clean Typographic Language + Framework Breakdown */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-y-2 gap-x-6">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                {data.languages.map((lang) => (
                  <div
                    key={lang.name}
                    className="inline-flex items-center gap-1.5 text-[12px]"
                  >
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: lang.color }}
                    />
                    <span className="text-[#111111] dark:text-white/85">
                      {lang.name}
                    </span>
                    {lang.framework && (
                      <span className="font-mono text-[10px] text-neutral-400 dark:text-white/35">
                        {lang.framework}
                      </span>
                    )}
                    <span className="font-mono text-[10.5px] tabular-nums text-neutral-500 dark:text-white/45">
                      {lang.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return (
      <div id="activity" className="relative z-10 mt-10 lg:mt-14">
        {content}
      </div>
    );
  }

  return (
    <section
      id="activity"
      className="relative w-full overflow-hidden bg-[#F3F2EE] py-20 text-[#111111] lg:py-24 dark:bg-[#0B0B0B] dark:text-white"
    >
      {content}
    </section>
  );
}
