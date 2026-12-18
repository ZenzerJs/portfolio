import { HeroWorkBridgeButton } from "@/components/hero/HeroWorkBridgeButton";
import { TechIcon } from "@/components/ui/TechIcon";

export const HERO_CORE_STACK = [
  "Next.js",
  "TypeScript",
  "Python",
  "React",
  "PostgreSQL",
  "Prisma",
  "FastAPI",
  "Ollama",
] as const;

export function HeroWorkBridge() {
  return (
    <div className="relative z-20 -mt-12 pb-2 sm:-mt-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 sm:h-28"
        style={{
          background:
            "linear-gradient(to bottom, rgba(8,11,18,0.88) 0%, rgba(8,11,18,0.44) 55%, rgba(8,11,18,0) 100%)",
        }}
      />

      <div className="page-container relative z-10">
        <div className="editorial-surface relative overflow-hidden px-4 py-3.5 sm:px-5 sm:py-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-accent/60 to-violet/55"
          />

          <HeroWorkBridgeButton />

          <ul
            aria-label="Core engineering stack"
            className="mt-2.5 flex flex-wrap gap-2"
          >
            {HERO_CORE_STACK.map((tech) => (
              <li
                key={tech}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[13px] font-medium text-soft"
              >
                <TechIcon name={tech} size={14} useSprite />
                <span>{tech}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
