import { skillGroups } from "@/data/portfolio";
import { SkillChipsMotion } from "@/components/SkillChipsMotion";
import { TechIcon } from "@/components/ui/TechIcon";

export function SkillChips() {
  return (
    <SkillChipsMotion>
      {skillGroups.map((group) => (
        <div
          key={group.title}
          data-skill-column
          className="editorial-surface p-5 sm:p-6"
        >
          <div
            data-skill-rule
            aria-hidden="true"
            className="h-px w-full origin-left bg-gradient-to-r from-border-hover via-border to-transparent"
          />
          <h3 className="pt-4 text-base font-semibold tracking-[-0.01em] text-foreground">
            {group.title}
          </h3>
          <ul className="mt-4 flex flex-wrap gap-2">
            {group.skills.map((skill) => (
              <li
                key={skill}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[13px] font-medium text-soft transition-colors hover:border-border-hover hover:bg-white/[0.09] hover:text-foreground"
              >
                <TechIcon name={skill} size={14} useSprite />
                <span>{skill}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </SkillChipsMotion>
  );
}
