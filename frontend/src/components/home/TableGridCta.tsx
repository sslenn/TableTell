"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function TableGridCta() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -999,
    y: -999,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = (time: number) => {
      const rootStyle = getComputedStyle(document.documentElement);
      const dotA =
        rootStyle.getPropertyValue("--cta-dot-a").trim() || "217, 119, 6";
      const dotB =
        rootStyle.getPropertyValue("--cta-dot-b").trim() || "245, 158, 11";

      ctx.clearRect(0, 0, width, height);
      const spacing = 22;
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const t = reducedMotion ? 1.5 : time * 0.0011;

      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const x = c * spacing;
          const y = r * spacing;

          // Keep center calm so headline and pill CTA stay crisp
          const dxCenter = (x - cx) / (width * 0.42);
          const dyCenter = (y - cy) / (height * 0.58);
          const centerDist = Math.sqrt(
            dxCenter * dxCenter + dyCenter * dyCenter
          );
          const centerMask = Math.min(
            1,
            Math.max(0.07, (centerDist - 0.42) * 1.1)
          );

          // Organic breathing data-heatmap wave
          const wave =
            Math.sin(c * 0.24 + t) * Math.cos(r * 0.28 - t * 0.7) * 0.5 + 0.5;

          // Subtle interactive illumination around cursor
          let hoverBoost = 0;
          if (mouseRef.current.active) {
            const mdx = x - mouseRef.current.x;
            const mdy = y - mouseRef.current.y;
            const mDist = Math.sqrt(mdx * mdx + mdy * mdy);
            if (mDist < 170) {
              hoverBoost = Math.pow(1 - mDist / 170, 2) * 0.85;
            }
          }

          const intensity = Math.min(1, wave * 0.62 * centerMask + hoverBoost);
          if (intensity < 0.06) continue;

          const isSecondary = wave > 0.84 && centerDist > 0.75;
          const radius = 1.0 + intensity * 1.3;
          ctx.fillStyle = isSecondary
            ? `rgba(${dotB}, ${intensity * 0.82})`
            : `rgba(${dotA}, ${intensity * 0.78})`;

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      className="relative w-full overflow-hidden py-24 text-center text-white sm:py-32"
      style={{ backgroundColor: "var(--cta-bg, #09090B)" }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      }}
      onMouseLeave={() => {
        mouseRef.current.active = false;
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
        <h2 className="text-[clamp(32px,5vw,48px)] font-normal tracking-[-0.025em] leading-[1.15]">
          <span className="bg-[linear-gradient(135deg,#FFFFFF_20%,#F59E0B_100%)] bg-clip-text text-transparent">
            Clean any dataset. Trust every insight.
          </span>
        </h2>

        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-stone-400 sm:text-[16px]">
          Upload CSV, JSONL, XML, or logs—or browse Hugging Face &amp; Kaggle
          with a 2-second Health Peek—scrub PII, query on DuckDB, and export
          reproducible Python scripts.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3.5">
          <Link
            href="/datasets"
            className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#141210] shadow-[0_8px_30px_rgba(255,255,255,0.14)] transition-colors hover:bg-[#FEF3C7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]"
          >
            <span>Open Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <p className="text-xs text-stone-500">
            Want to inspect data quality first?{" "}
            <Link
              href="/audit"
              className="text-stone-300 underline decoration-stone-600 underline-offset-4 transition-colors hover:text-white hover:decoration-stone-400"
            >
              Run a Quality Audit
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
