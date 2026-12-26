import { ArrowUpRight, MapPin, FileText } from "lucide-react";
import { GITHUB_URL, LINKEDIN_URL } from "../lib/links";
import { Mark } from "./Mark";
import { tools } from "../data/catalogue";

export default function Hero() {
  const kindling = tools.find((tool) => tool.id === "kindling");
  return (
    <section className="profile page-width" aria-labelledby="name-heading">
      <img
        className="portrait"
        src="/images/shrey.jpg"
        width="460"
        height="460"
        alt="Shrey Jariwala"
      />
      <div className="intro">
        <div className="location">
          <MapPin size={16} /> Toronto, Canada
        </div>
        <h1 id="name-heading">Shrey Jariwala</h1>
        <p>
          I’m a <strong>business analyst</strong> at <strong>PTAG</strong> who
          can’t leave a manual process alone. I connect{" "}
          <strong>
            <Mark name="NetSuite" /> NetSuite
          </strong>{" "}
          with payroll systems and build{" "}
          <strong>
            <Mark name="Power BI" /> Power BI
          </strong>{" "}
          reports for project teams.
        </p>
        {kindling && (
          <p>
            Outside work, I build small tools for myself.{" "}
            <a href={kindling.href}>
              <img width="21" height="21" alt="" src={kindling.icon} />
              {kindling.title}
            </a>{" "}
            is where I keep ideas I want to revisit.
          </p>
        )}
        <div className="profile-links">
          <a href="/resume/">
            <FileText size={17} />
            View résumé
          </a>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
            <Mark name="LinkedIn" />
            LinkedIn <ArrowUpRight size={14} />
          </a>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            <Mark name="GitHub" />
            GitHub <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </section>
  );
}
