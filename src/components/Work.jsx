import { ArrowUpRight, ArrowLeft } from "lucide-react";
import { catalogue, stories } from "../data/catalogue";
import { Skill } from "./Mark";
import ProjectArt from "./ProjectArt";
import ProjectExample from "./ProjectExample";

export function Work() {
  return (
    <section className="page-width page-section" id="work">
      <h2>Selected work</h2>
      {["lead", "supporting"].map((place) => (
        <div key={place} className="three-up story-group">
          {stories
            .filter((x) => x.place === place)
            .map((item) => (
              <a key={item.id} href={item.href} className="story-card">
                <ProjectArt item={item} />
                <div>
                  <small>
                    {item.status} · {item.year}
                  </small>
                  <h3>
                    {item.title}
                    <ArrowUpRight />
                  </h3>
                  <p>{item.summary}</p>
                </div>
              </a>
            ))}
        </div>
      ))}
      <h3 className="more">More work</h3>
      {catalogue
        .filter((x) => x.place === "index")
        .map((item) => {
          const Tag = item.href ? "a" : "article";
          return (
            <Tag
              key={item.id}
              className="work-row"
              href={item.href || undefined}
            >
              <ProjectArt item={item} />
              <div>
                <h3>
                  {item.title}
                  {item.href && <ArrowUpRight />}
                </h3>
                <p>{item.summary}</p>
              </div>
              <small>
                For{" "}
                {item.audience === "Just me"
                  ? "myself"
                  : item.audience.toLowerCase()}{" "}
                · {item.status} · {item.year}
              </small>
            </Tag>
          );
        })}
    </section>
  );
}

export function Story({ item }) {
  const next = item.tool || item.source;
  return (
    <article className="story page-width">
      <a className="back" href="/#work">
        <ArrowLeft size={17} /> Back to work
      </a>
      <ProjectArt item={item} />
      <h1>{item.title}</h1>
      <p>
        {item.audience} · {item.status} · {item.year}
      </p>
      <h2>What changed</h2>
      <p>{item.result}</p>
      <figure>
        <ProjectExample item={item} />
        <figcaption>Illustration with fictional data</figcaption>
      </figure>
      <h2>How it works</h2>
      <div className="role-tools">
        {item.tech.map((name) => (
          <Skill key={name} name={name} />
        ))}
      </div>
      {item.method.map(([heading, text]) => (
        <section key={heading}>
          <h3>{heading}</h3>
          <p>{text}</p>
        </section>
      ))}
      <a className="button primary" href={next || "/#contact"}>
        {item.tool
          ? "Use the tool"
          : item.source
            ? "See the code on GitHub"
            : "Have something similar?"}
        <ArrowUpRight />
      </a>
    </article>
  );
}
