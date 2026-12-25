import IndianFlag from "./IndianFlag";
import Tools from "./Tools";

const badges = ["PMP certified", "6+ years", "NetSuite Certified Dev Professional"];

export default function Hero() {
  return (
    <div className="max-w-[1080px] mx-auto px-6 pt-9 md:pt-16 pb-6 grid items-center gap-9 md:grid-cols-[1.14fr_1fr] lg:gap-16">
      <section className="min-w-0">
        <div className="flex items-center gap-2.5 mb-7">
          <div className="w-7 h-[18px] shrink-0 rounded-[2px] overflow-hidden shadow-sm">
            <IndianFlag className="w-full h-full" />
          </div>
          <span className="font-mono font-medium text-[clamp(10px,2.7vw,12px)] tracking-wide text-label">
            Surat, India&nbsp; → &nbsp;Toronto, Canada
          </span>
        </div>
        <h1 className="font-serif font-normal text-[clamp(44px,6vw,74px)] leading-[1.03] tracking-[-0.04em]">
          Shrey Jariwala
        </h1>
        <p className="mt-5 font-serif text-[clamp(25px,2.65vw,33px)] leading-[1.2] max-w-[25ch] text-ink-2">
          A curious systems person who{" "}
          <em className="text-blue">can’t leave a manual process alone.</em>
        </p>
        <p className="mt-5 text-base leading-[1.62] max-w-[50ch] text-ink-mute">
          I’m a business analyst and NetSuite admin in Toronto. I build integrations for finance teams, automate repetitive work and make small tools for everyday life.
        </p>
        <div className="flex flex-wrap gap-2 mt-6 font-mono text-[10.5px]">
          {badges.map((badge) => (
            <span key={badge} className="px-2.5 py-1.5 border border-line rounded-full text-label bg-card">
              {badge}
            </span>
          ))}
        </div>
      </section>
      <Tools />
    </div>
  );
}
