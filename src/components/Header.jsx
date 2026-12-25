import { useEffect, useRef, useState } from "react";
import { tools } from "../data/tools";
import "./Header.css";

const links = [
  ["/#experience", "Experience"],
  ["/#toolbelt", "Skills"],
  ["/#work", "Work"],
  ["/#curious", "Curious"],
  ["/resume/", "Resume"],
];

export default function Header() {
  const [menu, setMenu] = useState(null);
  const bar = useRef(null);
  const trigger = useRef(null);
  const currentTool = tools.find((tool) => location.pathname === tool.href);

  useEffect(() => {
    if (!menu) return;
    function outside(e) {
      if (!bar.current.contains(e.target)) setMenu(null);
    }
    function escape(e) {
      if (e.key === "Escape") {
        setMenu(null);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);

  function toggle(id) {
    return {
      "aria-expanded": menu === id,
      "aria-controls": id,
      onClick: (e) => {
        trigger.current = e.currentTarget;
        setMenu(menu === id ? null : id);
      },
    };
  }

  return (
    <header className="site-nav" ref={bar} onClick={(e) => {
      if (e.target.closest("a")) setMenu(null);
    }}>
      <div className="site-inner">
        <a className="site-brand" href="/#top"><span>SJ</span>Shrey Jariwala</a>
        <nav aria-label="Main">
          <div className="site-tools">
            <button {...toggle("tool-links")} className={currentTool ? "current" : ""}>
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.4" fill="none" aria-hidden="true">
                {[1.5,9.5].flatMap(x => [1.5,9.5].map(y => <rect key={x+"-"+y} x={x} y={y} width="5" height="5" rx="1.3"/>))}
              </svg>
              Tools
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>
            </button>
            <div id="tool-links" hidden={menu !== "tool-links"} className="site-popover">
              {tools.map(tool => (
                <a key={tool.href} href={tool.href} aria-current={tool === currentTool ? "page" : undefined}>
                  <img width="36" height="36" alt="" src={tool.icon}/>
                  <span><strong>{tool.name}</strong><small>{tool.tagline}</small></span>
                </a>
              ))}
              <a href="/#tools">All tools <span aria-hidden="true">→</span></a>
            </div>
          </div>
          <button className="site-menu" aria-label="Portfolio menu" {...toggle("portfolio-links")}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d={menu === "portfolio-links" ? "M4 4L16 16M4 16L16 4" : "M1 5h18M1 10h18M1 15h18"}/>
            </svg>
          </button>
          <div id="portfolio-links" data-open={menu === "portfolio-links"}>
            {links.map(([href, label]) => <a key={href} href={href} aria-current={href === location.pathname ? "page" : undefined}>{label}</a>)}
            <a className="site-contact" href="/#contact">Say hi</a>
          </div>
        </nav>
      </div>
    </header>
  );
}
