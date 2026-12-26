import { LayoutGrid, ChevronDown, Menu } from "lucide-react";
import { tools } from "../data/catalogue";

const links = [
  ["/#work", "Work"],
  ["/#experience", "Experience"],
  ["/#toolbelt", "Skills"],
  ["/resume/", "Résumé"],
  ["/#contact", "Get in touch"],
];

export default function Header({ path }) {
  const active = tools.find((tool) => tool.href === path);
  const items = links.map(([href, label]) => (
    <a key={href} href={href} aria-current={href === path ? "page" : undefined}>
      {label}
    </a>
  ));
  return (
    <header className="site-nav">
      <nav aria-label="Main">
        <a className="site-brand" href="/">
          <span>SJ</span>Shrey Jariwala
        </a>
        {active?.story && (
          <a className="tool-story" href={active.story}>
            Read the story
          </a>
        )}
        <details className="tool-menu">
          <summary>
            <LayoutGrid size={16} />
            Tools
            <ChevronDown size={14} />
          </summary>
          <div>
            {tools.map((tool) => (
              <a
                key={tool.id}
                href={tool.href}
                aria-current={tool === active ? "page" : undefined}
              >
                <img width="36" height="36" alt="" src={tool.icon} />
                <span>
                  <strong>{tool.title}</strong>
                  {tool.tagline && <small>{tool.tagline}</small>}
                </span>
              </a>
            ))}
            <a href="/#tools">
              All tools <span aria-hidden="true">→</span>
            </a>
          </div>
        </details>
        <div className="wide-links">{items}</div>
        <details className="narrow-links">
          <summary aria-label="Portfolio menu">
            <Menu size={22} />
          </summary>
          <div>
            {active?.story && <a href={active.story}>Read the story</a>}
            {items}
          </div>
        </details>
      </nav>
    </header>
  );
}
