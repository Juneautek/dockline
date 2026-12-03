import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useSiteInfo } from '../lib/site';

const linkCls = 'text-maritime underline underline-offset-2 hover:text-white';

export function LegalPage({ eyebrow, title, updated, children }: { eyebrow: string; title: string; updated: string; children: ReactNode }) {
  const operator = useSiteInfo()?.operator;
  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-12 py-16 w-full">
      <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-maritime mb-4">{eyebrow}</div>
      <h1 className="text-5xl md:text-6xl font-display uppercase text-white tracking-tight leading-none mb-3">{title}</h1>
      <p className="font-mono text-[10px] uppercase tracking-widest text-muted mb-10">Last updated {updated}</p>
      <div className="space-y-10 text-neutral-300 font-sans text-sm leading-relaxed">{children}</div>
      <p className="mt-14 pt-6 brutal-border-t font-mono text-[10px] uppercase tracking-widest text-muted leading-relaxed">
        Questions about this page? <Link to="/contact" className={linkCls}>Contact us</Link>
        {operator ? <>, or email <a href={`mailto:${operator.email}`} className={`${linkCls} normal-case`}>{operator.email}</a></> : null}.
      </p>
    </div>
  );
}

// Dockline is open source, so anyone can run a copy. This says who answers for this one.
export function OperatorSection({ title, lead }: { title: string; lead: string }) {
  const info = useSiteInfo();
  if (!info) return null;
  const op = info.operator;
  return (
    <Section title={title}>
      {op ? (
        <p>
          {lead} <strong className="text-white">{op.name}</strong>{op.location ? <> ({op.location})</> : null}. You can reach them
          at <a href={`mailto:${op.email}`} className={linkCls}>{op.email}</a> or through the <Link to="/contact" className={linkCls}>Contact page</Link>.
          Dockline is open-source software that anyone can run, and whoever runs a copy is responsible for that copy and its data.
        </p>
      ) : (
        <p className="border border-amber-300/40 bg-amber-300/5 p-4 text-amber-200">
          This copy of Dockline has not yet said who runs it. Until it does, there is no named person or business behind
          these terms. Use the <Link to="/contact" className={linkCls}>Contact page</Link> to reach whoever set it up.
        </p>
      )}
    </Section>
  );
}

// Shown only while no operator is named: a copy that names itself takes responsibility for its own wording.
export function DraftNotice() {
  const info = useSiteInfo();
  if (!info || info.operator) return null;
  return (
    <p className="border border-maritime/40 bg-maritime/5 p-4 font-mono text-[10px] uppercase tracking-widest leading-relaxed text-maritime">
      Plain-language starting point that comes with Dockline. It has not been reviewed by a lawyer for this site.
    </p>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-display uppercase text-white tracking-wide">{title}</h2>
      {children}
    </section>
  );
}

export const List = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc pl-5 space-y-2 marker:text-maritime">
    {items.map((item, i) => <li key={i}>{item}</li>)}
  </ul>
);
