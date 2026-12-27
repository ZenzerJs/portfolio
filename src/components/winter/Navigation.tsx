"use client";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { links } from "@/data/portfolio";
import { openCommandPalette } from "@/components/layout/CommandPalette";
import { navigateToSection } from "@/lib/sectionNavigation";

export function Navigation({ home = false }: { home?: boolean }) {
  return (
    <nav className="winter-nav" aria-label="Primary">
      <Link href="/" className="winter-mark" aria-label="Jayden Saha home">
        <svg
          viewBox="0 0 46 40"
          fill="none"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="2.3"
          aria-hidden="true"
        >
          <path d="M2 32 16 9l7 12L31 7l13 25H2Zm14 0 7-11m2 11 6-11 6 11" />
          <path d="M6 12V4M2 8h8" stroke="#8eedcf" />
        </svg>
        <span>Jayden Saha</span>
      </Link>
      <div>
        {home ? (
          <a
            href="#work"
            onClick={(e) => {
              e.preventDefault();
              navigateToSection("work");
            }}
          >
            Work
          </a>
        ) : (
          <Link href="/projects">Projects</Link>
        )}
        <a href={links.github} target="_blank" rel="noopener noreferrer">
          GitHub <ArrowUpRight size={15} />
        </a>
        <Link
          href={home ? "#contact" : "/#contact"}
          onClick={
            home
              ? (e) => {
                  e.preventDefault();
                  navigateToSection("contact");
                }
              : undefined
          }
        >
          Contact
        </Link>
        <button
          type="button"
          aria-label="Search projects and scene settings"
          title="Search and settings (Ctrl / ⌘ K)"
          onClick={openCommandPalette}
        >
          <Search size={18} />
        </button>
      </div>
    </nav>
  );
}
