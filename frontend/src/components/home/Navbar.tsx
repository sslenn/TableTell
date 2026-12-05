"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Database,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  TableTellMark,
  TableTellWordmark,
} from "@/components/brand/TableTellMark";
import { cn } from "@/lib/utils";

const PRODUCT_ITEMS = [
  {
    href: "/datasets",
    title: "Data Catalog",
    description: "Versioned Parquet snapshots & schema inference",
    icon: Database,
  },
  {
    href: "/audit",
    title: "Data Quality",
    description: "Column profiling, health scores & one-click cleaning",
    icon: ShieldCheck,
  },
  {
    href: "/studio",
    title: "Ask & Analyze",
    description: "Plain-language DuckDB SQL with live results",
    icon: Sparkles,
  },
] as const;

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it Works" },
  { href: "/privacy", label: "Privacy" },
  { href: "/#compare", label: "Compare" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function Navbar() {
  const [productOpen, setProductOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setProductOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProductOpen(false);
        setMobileOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full py-2">
      <div className="mx-auto flex h-[50px] max-w-[1200px] items-center justify-between px-6 lg:px-10">
        {/* Left: Floating white brand pill */}
        <Link
          href="/"
          className="flex h-[52px] items-center gap-2.5 rounded-full border border-[#E7E5E4]/80 bg-white/95 px-4 text-[#141210] shadow-xs backdrop-blur-md transition-colors hover:border-[#D6D3D1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
        >
          <TableTellMark size={24} />
          <TableTellWordmark className="text-[17px]" />
        </Link>

        {/* Center: Floating white desktop navigation pill */}
        <nav
          aria-label="Primary navigation"
          className="hidden h-[52px] items-center gap-1 rounded-full border border-[#E7E5E4] bg-white/95 px-3 shadow-xs backdrop-blur-md md:flex"
        >
          {/* Product Dropdown */}
          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={() => setProductOpen(true)}
            onMouseLeave={() => setProductOpen(false)}
          >
            <button
              type="button"
              aria-expanded={productOpen}
              aria-haspopup="menu"
              onClick={() => setProductOpen((prev) => !prev)}
              className={cn(
                "flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[15px] font-medium text-[#141210] transition-colors hover:bg-[#F8F7F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]",
                productOpen && "bg-[#F8F7F4]"
              )}
            >
              <span>Product</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-[#78716C] transition-transform duration-200",
                  productOpen && "rotate-180 text-[#D97706]"
                )}
              />
            </button>

            {productOpen && (
              <div className="absolute left-0 top-full pt-2.5">
                <div
                  role="menu"
                  className="w-[340px] rounded-[20px] border border-[#E7E5E4] bg-white p-2.5 shadow-xl"
                >
                  {PRODUCT_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setProductOpen(false)}
                        className="group flex items-start gap-3 rounded-[14px] p-2.5 transition-colors hover:bg-[#F8F7F4]"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-amber-400 shadow-xs">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-[#141210] transition-colors group-hover:text-[#B45309]">
                            {item.title}
                          </div>
                          <p className="mt-0.5 text-[12.5px] leading-snug text-[#57534E]">
                            {item.description}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full px-3 py-1.5 text-[15px] font-medium text-[#141210] transition-colors hover:bg-[#F8F7F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right: Actions + Mobile Drawer Trigger */}
        <div className="flex h-[52px] items-center gap-1.5 rounded-full border border-[#E7E5E4]/80 bg-white/95 px-2 shadow-xs backdrop-blur-md">
          <Link
            href="/sign-in"
            className="hidden rounded-full px-3 py-2 text-[15px] font-medium text-[#141210] transition-colors hover:text-[#B45309] sm:inline-flex"
          >
            Login
          </Link>
          <Link
            href="/studio"
            className="inline-flex items-center justify-center rounded-full bg-[#1C1917] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#292524] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
          >
            Open Workspace
          </Link>
          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#141210] transition-colors hover:bg-[#F8F7F4] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-[1200px] px-6 md:hidden">
          <div className="rounded-[20px] border border-[#E7E5E4] bg-white p-4 shadow-xl">
            <div className="mb-2 px-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#D97706]">
              Product
            </div>
            <div className="space-y-1">
              {PRODUCT_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-start gap-3 rounded-[14px] p-2.5 transition-colors hover:bg-[#F8F7F4]"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#3C3836] via-[#141210] to-[#1C1917] text-amber-400">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-[14px] font-semibold text-[#141210]">
                        {item.title}
                      </div>
                      <div className="text-[12.5px] text-[#57534E]">
                        {item.description}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="my-3 border-t border-[#E7E5E4]" />

            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-[15px] font-medium text-[#141210] transition-colors hover:bg-[#F8F7F4]"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/sign-in"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-[15px] font-medium text-[#141210] transition-colors hover:bg-[#F8F7F4] sm:hidden"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
