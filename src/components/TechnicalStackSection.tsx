import { useMemo, useState } from 'react';
import { SKILLS, type SkillItem } from '../content';

type StackFilter = 'all' | SkillItem['group'];

const STACK_GROUPS: readonly { readonly id: SkillItem['group']; readonly label: string }[] = [
  { id: 'languages', label: 'Languages' },
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend & Cloud' },
  { id: 'ai-tools', label: 'AI, Systems & IT' },
];

const SKILLS_BY_GROUP: Record<SkillItem['group'], readonly SkillItem[]> = {
  languages: SKILLS.filter((s) => s.group === 'languages'),
  frontend: SKILLS.filter((s) => s.group === 'frontend'),
  backend: SKILLS.filter((s) => s.group === 'backend'),
  'ai-tools': SKILLS.filter((s) => s.group === 'ai-tools'),
};

const STACK_FILTERS: readonly { readonly id: StackFilter; readonly label: string }[] = [
  { id: 'all', label: 'All' },
  ...STACK_GROUPS,
];

export function TechnicalStackSection() {
  const [activeGroup, setActiveGroup] = useState<StackFilter>('all');

  const filteredSkills = useMemo(() => {
    if (activeGroup === 'all') return SKILLS;
    return SKILLS.filter((skill) => skill.group === activeGroup);
  }, [activeGroup]);

  return (
    <section id="stack" className="relative z-10 mx-auto w-full max-w-[1380px] px-5 py-14 sm:px-10 sm:py-16">
      <div className="mb-6 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="max-w-[700px]">
          <h2
            className="font-editorial text-[44px] leading-[1.04] sm:text-[58px]"
            style={{ textShadow: 'var(--text-halo-strong)' }}
          >
            Technical Stack
          </h2>
          <p
            className="mt-2 text-[16px] leading-relaxed"
            style={{ color: 'var(--text-secondary)', textShadow: 'var(--text-halo-strong)' }}
          >
            Languages, frameworks, cloud platforms, and hardware tools I use across my projects and
            work.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter technical stack by category"
          className="flex flex-wrap items-center gap-2"
        >
          {STACK_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={activeGroup === f.id}
              onClick={() => setActiveGroup(f.id)}
              className="filter-pill"
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {activeGroup === 'all' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {STACK_GROUPS.map((group) => {
            const items = SKILLS_BY_GROUP[group.id];
            return (
              <section key={group.id} className="glass-panel flex flex-col p-6 sm:p-7">
                <div
                  className="mb-4 flex items-center justify-between gap-3 pb-3"
                  style={{ borderBottom: '1px solid var(--border-glass-subtle)' }}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="h-4 w-[3px] rounded-[1px]"
                      style={{ backgroundColor: 'var(--crimson-400)' }}
                    />
                    <h3 className="text-[20px] font-semibold tracking-[-0.015em]">{group.label}</h3>
                  </div>
                  <span
                    className="rounded-full border px-3 py-0.5 text-[13.5px] font-medium tabular-nums"
                    style={{
                      backgroundColor: 'var(--surface-chip)',
                      borderColor: 'var(--border-glass-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {items.length} tools
                  </span>
                </div>

                <ul className="m-0 flex list-none flex-col divide-y divide-white/10 p-0">
                  {items.map((skill) => (
                    <li key={skill.name} className="flex items-start gap-3.5 py-3 first:pt-1 last:pb-0">
                      <span
                        className="mt-0.5 flex h-8 min-w-[46px] shrink-0 items-center justify-center rounded-lg border px-2 text-[13.5px] font-semibold"
                        style={{
                          backgroundColor: 'var(--surface-badge)',
                          borderColor: 'var(--border-glass-default)',
                          color: 'var(--ice-pure)',
                        }}
                      >
                        {skill.badge}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                          <h4 className="text-[16px] font-semibold tracking-[-0.01em]">
                            {skill.name}
                          </h4>
                          <span className="text-[13.5px]" style={{ color: 'var(--text-eyebrow)' }}>
                            {skill.categoryLabel}
                          </span>
                        </div>
                        <p
                          className="mt-1 text-[14.5px] leading-[1.58]"
                          style={{ color: 'var(--text-body)' }}
                        >
                          {skill.context}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSkills.map((skill) => (
            <article
              key={skill.name}
              className="glass-card glass-card-interactive flex flex-col justify-between rounded-2xl p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-9 min-w-[42px] items-center justify-center rounded-xl border px-2 text-[13px] font-semibold"
                      style={{
                        backgroundColor: 'var(--surface-badge)',
                        borderColor: 'var(--border-glass-default)',
                        color: 'var(--ice-pure)',
                      }}
                    >
                      {skill.badge}
                    </span>
                    <h3 className="text-[16px] font-semibold tracking-[-0.01em]">{skill.name}</h3>
                  </div>

                  <span
                    className="shrink-0 rounded-full border px-3 py-0.5 text-[13px] font-medium"
                    style={{
                      backgroundColor: 'var(--surface-chip)',
                      borderColor: 'var(--border-glass-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {skill.categoryLabel}
                  </span>
                </div>

                <p className="mt-3.5 text-[14.5px] leading-[1.65]" style={{ color: 'var(--text-body)' }}>
                  {skill.context}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
