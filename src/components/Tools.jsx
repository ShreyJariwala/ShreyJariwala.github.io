import { tools } from "../data/tools";

function KindlingPreview({ artwork }) {
  return (
    <div className="idea-preview" aria-hidden="true">
      <div className="prints">
        {["left", "right", "center"].map((position) => (
          <span key={position} className={position}>
            <i style={{ backgroundImage: "url(" + artwork + ")" }} />
          </span>
        ))}
        <svg className="spark" viewBox="0 0 72 72" fill="#eb5525">
          {Array.from({ length: 12 }, (_, n) => (
            <rect key={n} x="32" y="1" width="8" height="36" transform={`rotate(${n*30 + 8} 36 36)`}/>
          ))}
        </svg>
      </div>
    </div>
  );
}

export default function Tools() {
  const [featured, ...others] = tools;
  return (
    <section id="tools" aria-label="Tools" className="scroll-mt-24 min-w-0">
      <a className="featured-tool" href={featured.href}>
        {featured.artwork && <KindlingPreview artwork={featured.artwork} />}
        <div className="px-6 pb-6 pt-5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="font-serif text-[34px] leading-none tracking-tight">{featured.name}</h2>
            <span className="text-blue font-medium text-sm flex items-center gap-2">
              Open tool <span aria-hidden="true" className="text-xl">→</span>
            </span>
          </div>
          <p className="text-ink-mute text-[15px] leading-[1.5]">{featured.summary}</p>
        </div>
      </a>
      {others.map(tool => (
        <a key={tool.href} href={tool.href} className="mt-3 flex items-center gap-3 rounded-xl border border-line bg-card p-4 hover:border-blue">
          <img width="40" height="40" src={tool.icon} alt="" className="rounded-lg" />
          <div><h3 className="font-display font-semibold">{tool.name}</h3>
            <p className="text-sm text-ink-mute">{tool.tagline}</p></div>
          <span className="ml-auto text-blue" aria-hidden="true">→</span>
        </a>
      ))}
    </section>
  );
}
