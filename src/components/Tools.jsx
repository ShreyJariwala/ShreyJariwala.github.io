import { ArrowRight, Plane, MapPinned, ListChecks } from "lucide-react";
import { tools, catalogue } from "../data/catalogue";

const workshopIcons = {
  "crew-scheduling": Plane,
  "toronto-recreation": MapPinned,
  "immigration-steps": ListChecks,
};
export default function Tools({ dates }) {
  return (
    <section id="tools" className="page-width page-section">
      <h2>Tools</h2>
      {tools.map((tool) => (
        <a className="featured-tool" key={tool.id} href={tool.href}>
          <div>
            <h3>
              <img src={tool.icon} width="42" height="42" alt="" />
              {tool.title}
            </h3>
            <p>{tool.summary}</p>
            <div className="actions">
              <span className="open-tool">
                {tool.status === "Use it" ? "Open tool" : tool.status}{" "}
                <ArrowRight size={17} />
              </span>
              <small>Updated {dates[tool.id]}</small>
            </div>
          </div>
          <div className="tool-preview">
            <img src={tool.artwork} alt={tool.title + " preview"} />
          </div>
        </a>
      ))}
      <div className="three-up workshop">
        {catalogue
          .filter((item) => item.kind === "placeholder")
          .map((item) => {
            const Icon = workshopIcons[item.id] || ListChecks;
            return (
              <article key={item.id}>
                <small>
                  <Icon size={17} />
                  {item.status}
                </small>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
              </article>
            );
          })}
      </div>
    </section>
  );
}
