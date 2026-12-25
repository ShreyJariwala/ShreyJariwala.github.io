import { stories } from "../data/catalogue";
import { Layers, Award } from "lucide-react";
import { Skill, Mark } from "./Mark";

const groups = [
  [
    "Business systems",
    [
      "NetSuite",
      "UKG Ready",
      "SuiteScript",
      "SuiteTalk",
      "Suitelets",
      "Oracle EPM",
      "Visio",
      "SharePoint",
      "Microsoft Entra ID",
    ],
  ],
  [
    "Data & reporting",
    [
      "Power BI",
      "Excel",
      "Power Query M",
      "DAX",
      "VBA",
      "R",
      "Star schema",
      "RLS",
      "EVM",
      "Project controls",
    ],
  ],
  [
    "Development & automation",
    [
      "JavaScript",
      "Node.js",
      "Google Apps Script",
      "Azure DevOps",
      "Power Apps",
      "Power Automate",
      "iOS Shortcuts",
      "Scriptable",
    ],
  ],
  [
    "Integration & delivery",
    [
      "API discovery",
      "Network traffic inspection",
      "Deployment pipelines",
      "OAuth 2.0",
    ],
  ],
];

const featured = [
  "NetSuite",
  "SuiteScript",
  "SuiteTalk",
  "UKG Ready",
  "Power BI",
  "Power Query M",
  "Google Apps Script",
];

export default function Toolbelt({ full }) {
  return (
    <section id="toolbelt" className="scroll-mt-24">
      <h2 className="section-title">
        <Layers />
        Skills &amp; tools
      </h2>
      {full ? (
        groups.map(([title, items]) => (
          <div key={title} className="skill-group">
            <h3>{title}</h3>
            <div>
              {items.map((name) => (
                <Skill key={name} name={name} />
              ))}
            </div>
          </div>
        ))
      ) : (
        <div className="skill-group">
          <div>
            {featured.map((name) => (
              <a
                key={name}
                href={stories.find((item) => item.tech.includes(name)).href}
              >
                <Skill name={name} />
              </a>
            ))}
          </div>
          <a className="back" href="/resume/">
            Full résumé and skills →
          </a>
        </div>
      )}
      <h2 className="section-title">
        <Award />
        Certifications
      </h2>
      <ul className="certifications">
        <li>
          <Mark name="PMP" size={24} />
          Project Management Professional (PMP)
        </li>
        <li>
          <Mark name="CAPM" size={24} />
          Certified Associate in Project Management (CAPM)
        </li>
        <li>
          <Mark name="NetSuite" size={24} />
          NetSuite Application Developer Professional
        </li>
        {full && (
          <>
            <li>
              <Mark name="Project controls" size={24} />
              Cost management
            </li>
            <li>
              <Mark name="Power BI" size={24} />
              Power BI for project controls
            </li>
          </>
        )}
      </ul>
    </section>
  );
}
