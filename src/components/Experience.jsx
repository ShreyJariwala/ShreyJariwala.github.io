import { BriefcaseBusiness, ArrowUpRight } from "lucide-react";
import { Skill } from "./Mark";

const employers = [
  {
    name: "PTAG",
    url: "https://ptaginc.com/",
    mark: "ptag",
    roles: [
      {
        title: "Intermediate Business Analyst",
        dates: "Jan 2024 – Present",
        detail:
          "I connect payroll and finance systems and build reports that help project teams track costs, staffing and progress.",
        skills: ["NetSuite", "UKG Ready", "Power BI"],
      },
      {
        title: "Sales Analyst · Digitization",
        dates: "Apr 2022 – Dec 2023",
        detail:
          "I built sales forecasting dashboards and automated the team’s KPI reporting.",
        skills: ["Power Apps", "Power Automate"],
      },
      {
        title: "Sales Development Intern",
        dates: "Jan – Apr 2022",
        detail:
          "I modeled sales forecasts and built dashboards for the sales team.",
        skills: ["Excel", "Power BI"],
      },
    ],
  },
  {
    name: "A.R. Corporation",
    url: "https://www.arcorporation.org.in/home/",
    mark: "ar",
    roles: [
      {
        title: "Junior Data Analyst",
        dates: "Feb 2020 – Mar 2021",
        detail:
          "I analyzed purchasing and inventory data to help the team identify slow-moving stock.",
      },
    ],
  },
  {
    name: "Aparna",
    mark: "aparna",
    roles: [
      {
        title: "Founder",
        dates: "Feb 2018 – Nov 2019",
        detail:
          "I started a textile venture sourcing Himalayan hemp and worked on denim made from hemp and cotton.",
      },
    ],
  },
];

export default function Experience({ full }) {
  return (
    <section id="experience" className="scroll-mt-24">
      <h2 className="section-title">
        <BriefcaseBusiness />
        Experience
      </h2>
      {employers.map(({ name, mark, url, roles }) => (
        <article className="employer" key={name}>
          <div className={`company-logo ${mark}`} aria-hidden="true">
            {mark === "aparna" ? (
              "A"
            ) : (
              <img alt="" src={`/marks/${mark}.png`} />
            )}
          </div>
          <div>
            <h3>
              {url ? (
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {name}
                  <ArrowUpRight size={15} />
                </a>
              ) : (
                name
              )}
            </h3>
            <ol>
              {roles.map(({ title, dates, detail, skills }) => (
                <li key={title}>
                  <div className="role">
                    <h4>{title}</h4>
                    <span>{dates}</span>
                  </div>
                  {full && <p>{detail}</p>}
                  {full && skills && (
                    <div className="role-tools">
                      {skills.map((name) => (
                        <Skill key={name} name={name} />
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </article>
      ))}
    </section>
  );
}
