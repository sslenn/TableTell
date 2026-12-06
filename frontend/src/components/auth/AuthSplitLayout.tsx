"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClerkLoaded, ClerkLoading, SignIn, SignUp } from "@clerk/nextjs";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  GitBranch,
  KeyRound,
  Lock,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import {
  TableTellMark,
  TableTellWordmark,
} from "@/components/brand/TableTellMark";
import { cn } from "@/lib/utils";

interface AuthSplitLayoutProps {
  mode: "sign-in" | "sign-up";
  hasClerkKey: boolean;
}

const CLERK_APPEARANCE = {
  variables: {
    colorPrimary: "#141210",
    colorText: "#141210",
    colorTextSecondary: "#57534E",
    colorBackground: "transparent",
    colorInputBackground: "#FFFFFF",
    colorInputText: "#141210",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "shadow-none w-full",
    card: "shadow-none border-0 p-0 bg-transparent w-full",
    header: "hidden",
    headerTitle: "hidden",
    headerSubtitle: "hidden",
    formFieldLabel: "text-[13px] font-medium text-[#141210]",
    formFieldInput:
      "h-11 rounded-xl border border-[#E7E5E4] bg-white px-3.5 text-sm text-[#141210] shadow-none focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/20",
    formButtonPrimary:
      "h-12 w-full rounded-full bg-[#141210] hover:bg-[#292524] text-sm font-semibold text-white shadow-none transition-colors focus-visible:ring-2 focus-visible:ring-[#D97706]/40",
    socialButtonsBlockButton:
      "h-11 rounded-xl border border-[#E7E5E4] bg-white hover:bg-[#F8F7F4] text-[#141210] shadow-none",
    dividerLine: "bg-[#E7E5E4]",
    dividerText: "text-xs text-[#78716C]",
    footer: "bg-transparent shadow-none",
    footerAction: "bg-transparent",
    footerActionText: "text-sm text-[#78716C]",
    footerActionLink: "font-medium text-[#B45309] hover:text-[#D97706]",
  },
};

const SLIDES = [
  {
    id: "duckdb-privacy",
    title: "Local DuckDB. Zero Raw Row Leakage.",
    subtitle:
      "Every other AI BI tool ships your raw tables to third-party LLMs. TableTell executes queries locally in DuckDB and sends only lightweight schema metadata.",
  },
  {
    id: "data-quality",
    title: "Clean Data First. Trusted Charts Always.",
    subtitle:
      "Audit missing values, duplicate keys, and outlier distributions locally before running a single query—then repair deterministically in one click.",
  },
  {
    id: "parquet-catalog",
    title: "Versioned Parquet Catalog in Seconds.",
    subtitle:
      "Every upload becomes an immutable columnar snapshot. Compare cleaning runs, inspect inferred schemas, and never overwrite your source file.",
  },
  {
    id: "byok-gemini",
    title: "Bring Your Own Gemini Key.",
    subtitle:
      "Run Data Catalog and Quality 100% offline, or plug in your own Google AI key for Ask & Analyze under a strict read-only DuckDB SQL guard.",
  },
] as const;

const WATERMARK_DOTS = [30, 110, 190];

function SlideVisual({ slideId }: { slideId: (typeof SLIDES)[number]["id"] }) {
  if (slideId === "duckdb-privacy") {
    return (
      <div className="mt-10 flex w-full flex-col items-center">
        {/* Signal Amber Prompt Pill */}
        <div className="rounded-full bg-[#D97706] px-5 py-2.5 text-[13.5px] font-medium text-white shadow-[0_10px_28px_-8px_rgba(217,119,6,0.5)]">
          &ldquo;What&apos;s my average sales for Q3 and Q4?&rdquo;
        </div>

        {/* White Answer Card */}
        <div className="mt-2.5 rounded-2xl border border-[#E7E5E4] bg-white px-5 py-3 text-[13px] font-medium text-[#141210] shadow-xs">
          <span>Q3 avg: $84,200 · Q4 avg: $112,500</span>
          <span
            aria-hidden="true"
            className="tt-cursor-blink ml-1 inline-block h-[1.05em] w-[2px] translate-y-[2px] bg-[#D97706]"
          />
        </div>

        {/* Vertical Connector to Hub Tile */}
        <div className="h-7 w-px bg-[#D6D3D1]" aria-hidden="true" />

        {/* Centered TableTell Hub Tile */}
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E7E5E4] bg-white shadow-sm">
          <TableTellMark size={28} />
        </div>

        {/* 3 Angled SVG Connector Lines */}
        <svg
          viewBox="0 0 264 52"
          fill="none"
          aria-hidden="true"
          className="h-[52px] w-[264px] shrink-0"
        >
          <path
            d="M132 0 V14 C132 22 126 26 118 26 H54 C46 26 42 32 42 40 V52"
            stroke="#D6D3D1"
            strokeWidth="1.5"
          />
          <path
            d="M132 0 V52"
            stroke="#D97706"
            strokeWidth="1.75"
          />
          <path
            d="M132 0 V14 C132 22 138 26 146 26 H210 C218 26 222 32 222 40 V52"
            stroke="#D97706"
            strokeWidth="1.75"
          />
        </svg>

        {/* 3 Source Icon Cards */}
        <div className="grid w-full max-w-[288px] grid-cols-3 gap-3.5">
          <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E7E5E4] bg-white px-3 py-3.5 shadow-xs">
            <FileText className="h-5 w-5 text-[#57534E]" />
            <span className="text-[11.5px] font-semibold text-[#141210]">
              CSV
            </span>
          </div>

          <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#D97706]/45 bg-white px-3 py-3.5 shadow-xs">
            <Database className="h-5 w-5 text-[#D97706]" />
            <span className="text-[11.5px] font-semibold text-[#141210]">
              Parquet
            </span>
          </div>

          <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#059669]/35 bg-white px-3 py-3.5 shadow-xs">
            <FileSpreadsheet className="h-5 w-5 text-[#059669]" />
            <span className="text-[11.5px] font-semibold text-[#141210]">
              Excel
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (slideId === "data-quality") {
    return (
      <div className="mt-10 w-full max-w-[360px] rounded-2xl border border-[#E7E5E4] bg-white p-5 text-left shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#78716C]">
              Quality Health Score
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-3xl font-bold tracking-tight text-[#141210]">
                97
              </span>
              <span className="text-sm font-medium text-[#78716C]">/100</span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified
          </span>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F8F7F4]">
          <div className="h-full w-[97%] rounded-full bg-[#059669]" />
        </div>

        <div className="mt-4 space-y-2">
          {[
            { label: "0 duplicate primary keys", tag: "Passed" },
            { label: "312 null tenures imputed", tag: "Fixed" },
            { label: "ISO-8601 dates normalized", tag: "Fixed" },
          ].map((check) => (
            <div
              key={check.label}
              className="flex items-center justify-between rounded-xl border border-[#E7E5E4] bg-[#F8F7F4]/70 px-3.5 py-2 text-xs"
            >
              <span className="flex items-center gap-2 font-medium text-[#141210]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                {check.label}
              </span>
              <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                {check.tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slideId === "parquet-catalog") {
    return (
      <div className="mt-10 flex w-full max-w-[360px] flex-col items-center">
        <div className="w-full rounded-2xl border border-[#E7E5E4] bg-white p-4 text-left shadow-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#141210]">
              <GitBranch className="h-3.5 w-3.5 text-[#78716C]" />
              v1 raw snapshot
            </span>
            <span className="rounded-full bg-[#F8F7F4] px-2.5 py-0.5 text-[11px] font-medium text-[#57534E]">
              Immutable
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[11.5px] text-[#78716C]">
            ecommerce_churn.parquet · 50,420 rows · 14 cols
          </p>
        </div>

        <div className="my-2 flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-[11px] font-semibold text-[#B45309]">
          <ArrowDown className="h-3 w-3" />
          <span>Deterministic clean · 18ms</span>
        </div>

        <div className="w-full rounded-2xl border border-[#D97706]/55 bg-white p-4 text-left shadow-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#141210]">
              <Database className="h-3.5 w-3.5 text-[#D97706]" />
              v2 cleaned snapshot
            </span>
            <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
              Active in DuckDB
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[11.5px] text-[#57534E]">
            Health 97/100 · Zero overwrites · Instant rollback
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-10 w-full max-w-[360px] space-y-3 text-left">
      <div className="flex items-center justify-between rounded-2xl border border-[#E7E5E4] bg-white px-4 py-3.5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-amber-400">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[13px] font-semibold text-[#141210]">
              BYOK Gemini API Key
            </div>
            <div className="text-[11.5px] text-[#78716C]">
              Scoped strictly to your Google AI quota
            </div>
          </div>
        </div>
        <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
          Optional
        </span>
      </div>

      <div className="rounded-2xl bg-[#141210] p-4 font-mono text-[12px] text-stone-300 shadow-xs">
        <div className="mb-2.5 flex items-center justify-between text-[11px] text-stone-400">
          <span className="inline-flex items-center gap-1.5 text-stone-200">
            <Terminal className="h-3.5 w-3.5 text-amber-400" />
            Read-Only SQL Guard
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <Lock className="h-3 w-3" />
            enforced
          </span>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between rounded-lg bg-stone-900/90 px-3 py-1.5">
            <span className="text-stone-200">SELECT region, AVG(sales)</span>
            <span className="text-[10.5px] font-semibold text-emerald-400">
              ALLOWED
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-stone-900/90 px-3 py-1.5">
            <span className="text-stone-400">DROP TABLE / DELETE</span>
            <span className="text-[10.5px] font-semibold text-amber-400">
              BLOCKED
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const DRAG_THRESHOLD_PX = 55;

export function AuthSplitLayout({ mode, hasClerkKey }: AuthSplitLayoutProps) {
  const router = useRouter();
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [timerResetKey, setTimerResetKey] = useState(0);

  const dragStartXRef = useRef<number | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  // Local dev preview form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (carouselPaused || isDragging) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) return;

    const interval = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5500);

    return () => window.clearInterval(interval);
  }, [carouselPaused, isDragging, timerResetKey]);

  function goToSlide(index: number) {
    setActiveSlide(((index % SLIDES.length) + SLIDES.length) % SLIDES.length);
    setTimerResetKey((prev) => prev + 1);
  }

  function goToNext() {
    setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    setTimerResetKey((prev) => prev + 1);
  }

  function goToPrev() {
    setActiveSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
    setTimerResetKey((prev) => prev + 1);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button, a")) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartXRef.current = event.clientX;
    activePointerIdRef.current = event.pointerId;
    setIsDragging(true);
    setDragOffset(0);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (
      dragStartXRef.current === null ||
      activePointerIdRef.current !== event.pointerId
    ) {
      return;
    }
    setDragOffset(event.clientX - dragStartXRef.current);
  }

  function finishPointerDrag(
    event: React.PointerEvent<HTMLDivElement>,
    cancelled: boolean
  ) {
    if (
      dragStartXRef.current === null ||
      activePointerIdRef.current !== event.pointerId
    ) {
      return;
    }

    const deltaX = event.clientX - dragStartXRef.current;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    dragStartXRef.current = null;
    activePointerIdRef.current = null;
    setIsDragging(false);
    setDragOffset(0);

    if (!cancelled) {
      if (deltaX < -DRAG_THRESHOLD_PX) {
        goToNext();
      } else if (deltaX > DRAG_THRESHOLD_PX) {
        goToPrev();
      }
    }
  }

  function handleShowcaseKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToNext();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPrev();
    }
  }

  function handleLocalDevSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/datasets");
  }

  const isSignIn = mode === "sign-in";

  return (
    <div className="grid min-h-screen gap-6 bg-white p-4 text-[#141210] lg:grid-cols-2 lg:p-5">
      {/* Left Column: Auth Form */}
      <div className="mx-auto flex w-full max-w-[400px] flex-col justify-center px-4 py-8">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2.5 rounded-md text-[#141210] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
        >
          <TableTellMark size={28} />
          <TableTellWordmark className="text-[20px]" />
        </Link>

        <h1 className="mt-8 text-[26px] font-semibold tracking-[-0.02em] text-[#141210]">
          {isSignIn ? "Login to continue" : "Create your account"}
        </h1>
        <p className="mt-1.5 text-sm text-[#78716C]">
          No setup friction. Local DuckDB &amp; Parquet workspace.
        </p>

        {hasClerkKey ? (
          <div className="mt-7 w-full">
            <ClerkLoading>
              <div className="space-y-3 animate-pulse">
                <div className="h-11 w-full rounded-xl bg-[#E7E5E4]/70" />
                <div className="h-11 w-full rounded-xl bg-[#E7E5E4]/70" />
                <div className="h-12 w-full rounded-full bg-[#141210]/15" />
              </div>
            </ClerkLoading>
            <ClerkLoaded>
              {isSignIn ? (
                <SignIn
                  appearance={CLERK_APPEARANCE}
                  routing="path"
                  path="/sign-in"
                  signUpUrl="/sign-up"
                  fallbackRedirectUrl="/datasets"
                />
              ) : (
                <SignUp
                  appearance={CLERK_APPEARANCE}
                  routing="path"
                  path="/sign-up"
                  signInUrl="/sign-in"
                  fallbackRedirectUrl="/datasets"
                />
              )}
            </ClerkLoaded>
          </div>
        ) : (
          <div className="mt-7 w-full">
            <form onSubmit={handleLocalDevSubmit} className="space-y-4">
              {!isSignIn && (
                <div>
                  <label
                    htmlFor="tt-auth-name"
                    className="mb-1.5 block text-[13px] font-medium text-[#141210]"
                  >
                    Full name
                  </label>
                  <input
                    id="tt-auth-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Alex Rivera"
                    className="h-11 w-full rounded-xl border border-[#E7E5E4] bg-white px-3.5 text-sm text-[#141210] outline-none transition-colors placeholder:text-[#A8A29E] focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/20"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="tt-auth-email"
                  className="mb-1.5 block text-[13px] font-medium text-[#141210]"
                >
                  Work email
                </label>
                <input
                  id="tt-auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  className="h-11 w-full rounded-xl border border-[#E7E5E4] bg-white px-3.5 text-sm text-[#141210] outline-none transition-colors placeholder:text-[#A8A29E] focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="tt-auth-password"
                  className="mb-1.5 block text-[13px] font-medium text-[#141210]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="tt-auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isSignIn ? "current-password" : "new-password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="h-11 w-full rounded-xl border border-[#E7E5E4] bg-white pr-11 pl-3.5 text-sm text-[#141210] outline-none transition-colors placeholder:text-[#A8A29E] focus:border-[#D97706] focus:ring-2 focus:ring-[#D97706]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#78716C] transition-colors hover:bg-[#F8F7F4] hover:text-[#141210]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#141210] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
              >
                <span>Continue to Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Secondary Auth Links */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[13px] text-[#78716C]">
              {isSignIn ? (
                <>
                  <Link
                    href="/datasets"
                    className="transition-colors hover:text-[#141210]"
                  >
                    Forgot Password?
                  </Link>
                  <span aria-hidden="true" className="text-[#D6D3D1]">
                    ·
                  </span>
                  <Link
                    href="/sign-up"
                    className="font-medium text-[#B45309] transition-colors hover:text-[#D97706]"
                  >
                    Create an account
                  </Link>
                </>
              ) : (
                <>
                  <span>Already have an account?</span>
                  <Link
                    href="/sign-in"
                    className="font-medium text-[#B45309] transition-colors hover:text-[#D97706]"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>

            {/* Quiet Local Dev Bypass Pill */}
            <div className="mt-7 flex justify-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E5E4] bg-[#F8F7F4] px-3.5 py-1.5 text-center text-[11.5px] leading-snug text-[#57534E]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#059669]" />
                <span>
                  Local dev auth bypass active — configure Clerk keys for
                  production login
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Interactive Swipeable Showcase Carousel */}
      <aside
        aria-label="TableTell product highlights"
        aria-roledescription="carousel"
        tabIndex={0}
        onKeyDown={handleShowcaseKeyDown}
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
        className="relative hidden flex-col items-center justify-center overflow-hidden rounded-[24px] border border-[#E7E5E4]/80 bg-[#F8F7F4] py-12 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]/50 lg:flex"
      >
        {/* Oversized Cropped Architectural Dot-Matrix Watermark */}
        <svg
          width="240"
          height="240"
          viewBox="0 0 220 220"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-10 opacity-[0.07]"
        >
          {WATERMARK_DOTS.map((y, r) =>
            WATERMARK_DOTS.map((x, c) => {
              const isTopBar = r === 0;
              const isStem = c === 1 && r > 0;
              const isCenter = r === 0 && c === 1;
              const fill = isCenter
                ? "#D97706"
                : isTopBar || isStem
                  ? "#141210"
                  : "#57534E";
              const radius = isTopBar || isStem ? 24 : 15;
              return (
                <circle key={`${r}-${c}`} cx={x} cy={y} r={radius} fill={fill} />
              );
            })
          )}
        </svg>

        {/* Top 4-Dot Carousel Indicator */}
        <div
          role="tablist"
          aria-label="Product feature slides"
          className="relative z-10 mb-10 flex items-center justify-center gap-2 px-6"
        >
          {SLIDES.map((slide, idx) => {
            const active = idx === activeSlide;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Slide ${idx + 1}: ${slide.title}`}
                onClick={() => goToSlide(idx)}
                className={cn(
                  "h-1.5 cursor-pointer rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]",
                  active
                    ? "w-6 bg-[#141210]"
                    : "w-1.5 bg-[#D6D3D1] hover:bg-[#78716C]"
                )}
              />
            );
          })}
        </div>

        {/* Horizontal Sliding & Draggable Viewport */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => finishPointerDrag(event, false)}
          onPointerCancel={(event) => finishPointerDrag(event, true)}
          className="relative z-10 w-full cursor-grab overflow-hidden select-none touch-pan-y active:cursor-grabbing"
        >
          <div
            style={{
              transform: `translateX(calc(-${activeSlide * 100}% + ${dragOffset}px))`,
            }}
            className={cn(
              "flex w-full will-change-transform motion-reduce:transition-none",
              isDragging
                ? "transition-none duration-0"
                : "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            )}
          >
            {SLIDES.map((slide, idx) => (
              <div
                key={slide.id}
                role="tabpanel"
                aria-hidden={idx !== activeSlide}
                className="w-full shrink-0 px-12"
              >
                <div className="mx-auto flex w-full max-w-[440px] flex-col items-center">
                  <h2 className="text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#141210]">
                    {slide.title}
                  </h2>
                  <p className="mt-3 text-[14.5px] leading-[1.6] text-[#57534E]">
                    {slide.subtitle}
                  </p>

                  <SlideVisual slideId={slide.id} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
