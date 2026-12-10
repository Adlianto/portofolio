"use client";

import type { ProjectItem } from "@/lib/projects";

interface ProjectArtworkProps {
  project: ProjectItem;
  variant?: "card" | "thumb" | "hero" | "detail-a" | "detail-b";
  interactiveInspect?: boolean;
  className?: string;
}

export default function ProjectArtwork({
  project,
  variant = "card",
  interactiveInspect = false,
  className = "",
}: ProjectArtworkProps) {
  const { theme } = project;
  const isLightSurface =
    theme.motif === "editorial" || theme.motif === "blocks";
  const isThumb = variant === "thumb";
  const isHero = variant === "hero";
  const isDetailB = variant === "detail-b";

  return (
    <div
      className={`relative h-full w-full overflow-hidden select-none ${className}`}
      style={{ backgroundColor: theme.bg }}
    >
      {/* Ambient Radial Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDetailB
            ? `radial-gradient(circle at 75% 28%, ${theme.secondary}44 0%, transparent 56%), radial-gradient(circle at 22% 78%, ${theme.primary}3d 0%, transparent 58%)`
            : `radial-gradient(circle at 24% 24%, ${theme.primary}42 0%, transparent 56%), radial-gradient(circle at 80% 78%, ${theme.secondary}40 0%, transparent 58%)`,
        }}
      />

      {/* Subtle Architectural Grid inside Poster */}
      {!isThumb && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage: isLightSurface
              ? "linear-gradient(to right, rgba(0,0,0,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.07) 1px, transparent 1px)"
              : "linear-gradient(to right, rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.07) 1px, transparent 1px)",
            backgroundSize: isHero ? "44px 44px" : "28px 28px",
          }}
        />
      )}

      {/* Bespoke Geometric Vector Poster per Motif */}
      <svg
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={`h-full w-full transition-transform duration-700 ease-out ${
          interactiveInspect ? "scale-[1.04]" : "scale-100"
        }`}
      >
        {theme.motif === "orbit" && (
          <g>
            <circle cx="400" cy="250" r="215" fill={theme.primary} />
            <circle cx="400" cy="250" r="132" fill={theme.bg} />
            <ellipse
              cx="400"
              cy="250"
              rx="102"
              ry="38"
              transform="rotate(-28 400 250)"
              fill="none"
              stroke={theme.accent}
              strokeWidth="4"
              opacity="0.85"
            />
            <ellipse
              cx="400"
              cy="250"
              rx="102"
              ry="38"
              transform="rotate(32 400 250)"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="4"
              opacity="0.9"
            />
            <circle cx="400" cy="250" r="22" fill={theme.secondary} />
            <circle cx="170" cy="360" r="56" fill={theme.bg} />
            <circle
              cx="170"
              cy="360"
              r="38"
              fill="none"
              stroke={theme.primary}
              strokeWidth="12"
            />
            <path
              d="M610 110 L690 190 L610 270 L530 190 Z"
              fill={theme.secondary}
              opacity="0.92"
            />
            <circle cx="635" cy="390" r="68" fill={theme.secondary} />
            <path
              d="M590 390 A45 45 0 0 1 680 390 Z"
              fill={theme.bg}
            />
          </g>
        )}

        {theme.motif === "pulse" && (
          <g>
            <rect
              x="90"
              y="88"
              width="620"
              height="324"
              rx="34"
              fill={theme.surface}
              stroke={theme.primary}
              strokeOpacity="0.35"
              strokeWidth="3"
            />
            <circle cx="235" cy="250" r="96" fill={theme.secondary} opacity="0.28" />
            <circle
              cx="235"
              cy="250"
              r="68"
              fill="none"
              stroke={theme.primary}
              strokeWidth="14"
            />
            <circle cx="235" cy="250" r="24" fill={theme.accent} />
            <path
              d="M365 275 L418 275 L446 182 L486 322 L524 220 L558 265 L650 265"
              fill="none"
              stroke={theme.accent}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="370"
              y="128"
              width="136"
              height="26"
              rx="13"
              fill={theme.primary}
              opacity="0.85"
            />
            <rect
              x="522"
              y="128"
              width="86"
              height="26"
              rx="13"
              fill={theme.secondary}
              opacity="0.7"
            />
          </g>
        )}

        {theme.motif === "editorial" && (
          <g>
            <circle cx="485" cy="248" r="154" fill={theme.primary} />
            <path
              d="M110 380 C 180 260, 290 250, 360 355"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <circle cx="185" cy="415" r="96" fill="#D6C7BE" />
            <rect
              x="585"
              y="108"
              width="66"
              height="66"
              rx="14"
              transform="rotate(18 618 141)"
              fill={theme.secondary}
            />
            <polygon
              points="520,395 550,335 582,380 622,355 604,420 538,425"
              fill={theme.ink}
            />
            <circle
              cx="275"
              cy="170"
              r="38"
              fill="none"
              stroke={theme.ink}
              strokeWidth="8"
              opacity="0.75"
            />
            <path
              d="M210 120 L265 148 L228 182 Z"
              fill={theme.ink}
            />
          </g>
        )}

        {theme.motif === "matrix" && (
          <g>
            <rect
              x="76"
              y="72"
              width="290"
              height="356"
              rx="28"
              fill="#2563EB"
            />
            <circle cx="221" cy="250" r="96" fill={theme.bg} />
            <path
              d="M155 184 L287 316 M287 184 L155 316"
              stroke={theme.accent}
              strokeWidth="18"
              strokeLinecap="round"
            />
            <rect
              x="404"
              y="92"
              width="318"
              height="144"
              rx="26"
              fill={theme.surface}
              stroke={theme.secondary}
              strokeWidth="4"
            />
            <rect
              x="438"
              y="132"
              width="190"
              height="20"
              rx="10"
              fill={theme.secondary}
            />
            <rect
              x="438"
              y="172"
              width="130"
              height="20"
              rx="10"
              fill={theme.accent}
            />
            <rect
              x="404"
              y="264"
              width="318"
              height="144"
              rx="26"
              fill={theme.secondary}
            />
            <circle cx="645" cy="336" r="38" fill={theme.bg} />
            <rect
              x="442"
              y="322"
              width="142"
              height="28"
              rx="14"
              fill={theme.bg}
            />
          </g>
        )}

        {theme.motif === "lensing" && (
          <g>
            <ellipse
              cx="400"
              cy="255"
              rx="295"
              ry="74"
              transform="rotate(-14 400 255)"
              fill="none"
              stroke={theme.primary}
              strokeWidth="34"
              opacity="0.9"
            />
            <ellipse
              cx="400"
              cy="255"
              rx="240"
              ry="48"
              transform="rotate(-14 400 255)"
              fill="none"
              stroke={theme.accent}
              strokeWidth="10"
            />
            <circle
              cx="400"
              cy="250"
              r="118"
              fill={theme.primary}
              opacity="0.24"
            />
            <circle
              cx="400"
              cy="250"
              r="92"
              fill="#050505"
              stroke={theme.accent}
              strokeWidth="7"
            />
            <path
              d="M150 288 C 260 228, 540 185, 658 214"
              fill="none"
              stroke={theme.accent}
              strokeWidth="12"
              strokeLinecap="round"
            />
          </g>
        )}

        {theme.motif === "daemon" && (
          <g>
            <polygon
              points="400,76 565,168 565,332 400,424 235,332 235,168"
              fill={theme.surface}
              stroke={theme.primary}
              strokeWidth="10"
            />
            <polygon
              points="400,136 508,196 508,304 400,364 292,304 292,196"
              fill="none"
              stroke={theme.secondary}
              strokeWidth="8"
            />
            <circle cx="400" cy="250" r="46" fill={theme.primary} />
            <circle cx="150" cy="145" r="34" fill={theme.secondary} />
            <circle cx="652" cy="355" r="44" fill={theme.primary} opacity="0.85" />
          </g>
        )}

        {theme.motif === "upscale" && (
          <g>
            <rect
              x="92"
              y="84"
              width="296"
              height="332"
              rx="28"
              fill={theme.surface}
            />
            <rect
              x="136"
              y="134"
              width="72"
              height="72"
              rx="10"
              fill={theme.primary}
              opacity="0.45"
            />
            <rect
              x="224"
              y="134"
              width="72"
              height="72"
              rx="10"
              fill={theme.secondary}
              opacity="0.45"
            />
            <rect
              x="136"
              y="222"
              width="72"
              height="72"
              rx="10"
              fill={theme.secondary}
              opacity="0.35"
            />
            <rect
              x="224"
              y="222"
              width="72"
              height="72"
              rx="10"
              fill={theme.primary}
              opacity="0.75"
            />
            <rect
              x="412"
              y="84"
              width="296"
              height="332"
              rx="28"
              fill={theme.primary}
            />
            <circle cx="560" cy="250" r="96" fill={theme.bg} />
            <circle cx="560" cy="250" r="46" fill={theme.secondary} />
            <line
              x1="400"
              y1="56"
              x2="400"
              y2="444"
              stroke={theme.accent}
              strokeWidth="6"
              strokeDasharray="12 10"
            />
          </g>
        )}

        {theme.motif === "blocks" && (
          <g>
            <rect
              x="88"
              y="86"
              width="250"
              height="152"
              rx="24"
              fill={theme.ink}
            />
            <circle cx="164" cy="162" r="34" fill={theme.primary} />
            <rect
              x="362"
              y="86"
              width="350"
              height="152"
              rx="24"
              fill={theme.primary}
            />
            <rect
              x="404"
              y="148"
              width="210"
              height="28"
              rx="14"
              fill={theme.ink}
            />
            <rect
              x="88"
              y="262"
              width="374"
              height="152"
              rx="24"
              fill={theme.surface}
              stroke={theme.ink}
              strokeWidth="5"
            />
            <rect
              x="130"
              y="324"
              width="180"
              height="26"
              rx="13"
              fill={theme.ink}
            />
            <rect
              x="486"
              y="262"
              width="226"
              height="152"
              rx="24"
              fill={theme.secondary}
            />
            <circle cx="599" cy="338" r="42" fill="#FFFFFF" />
          </g>
        )}
      </svg>

      {/* Architectural Spec Overlay on Hero / Detail Plates */}
      {(isHero || variant === "detail-a" || variant === "detail-b") && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between p-6 sm:p-10">
          <div
            className={`inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] backdrop-blur-md ${
              isLightSurface
                ? "border border-black/12 bg-white/75 text-[#111111]"
                : "border border-white/15 bg-black/45 text-white/85"
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: theme.primary }}
            />
            <span>
              {project.index} / {project.scope}
            </span>
          </div>

          {interactiveInspect && (
            <div className="hidden rounded-2xl border border-white/15 bg-[#0A0A0A]/80 px-4 py-3 font-mono text-[11.5px] text-white/85 backdrop-blur-md sm:block">
              <div className="text-white/45">STACK PIPELINE</div>
              <div className="mt-1">{project.stack.join(" → ")}</div>
            </div>
          )}
        </div>
      )}

      {/* Cylindrical 3D Lighting Sheen for Spiral Cards */}
      {variant === "card" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(105deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 38%, rgba(0,0,0,0.22) 100%)",
          }}
        />
      )}
    </div>
  );
}
