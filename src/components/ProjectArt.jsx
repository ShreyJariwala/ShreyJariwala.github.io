const samples = [
  ["Oak Studio", "Oak Studio"],
  ["Lime Works", "Lime Works"],
  ["Fern Co.", "Fern Company"],
  ["Bay East", "Bay West"],
];

function Payroll({ demo }) {
  return (
    <div className="payroll">
      <div className="stops">
        <b>Payroll</b>
        <b>Ledger</b>
      </div>
      <div className="track">
        <span>Oak / Crew A / Fit</span>
        <i>→</i>
        <span>Oak</span>
        <span>Crew A</span>
        <span>Fit</span>
      </div>
      {demo && (
        <>
          <div className="track follow">
            <span>Elm / Crew B / Cut</span>
            <i>→</i>
            <span>Elm</span>
            <span>Crew B</span>
            <span>Cut</span>
          </div>
          <div className="track follow">
            <span>Ash / Crew C / Fix</span>
            <i>→</i>
            <span>Ash</span>
            <span>Crew C</span>
            <span>Fix</span>
          </div>
          <div className="demo-control">
            <button className="button primary" data-payroll>
              Send first row
            </button>
            <span role="status">The ledger needs three fields.</span>
          </div>
        </>
      )}
    </div>
  );
}

function Matching({ demo }) {
  return (
    <div className="matching">
      <div className="stops">
        <b>List A</b>
        <b>List B</b>
      </div>
      {samples.slice(0, demo ? 4 : 3).map(([a, b], i) => (
        <div key={a} className="pair" data-check={i > 1 || undefined}>
          <span>{a}</span>
          <i>
            <b>{i > 1 ? "?" : "✓"}</b>
          </i>
          <span>{b}</span>
          {demo && i > 1 && (
            <div className="actions">
              <button
                className="button"
                data-choice="Accepted"
                aria-label={`Accept ${a} and ${b}`}
              >
                Accept
              </button>
              <button
                className="button"
                data-choice="Rejected"
                aria-label={`Reject ${a} and ${b}`}
              >
                Reject
              </button>
            </div>
          )}
        </div>
      ))}
      {demo && (
        <div className="demo-control">
          <button data-match className="button primary">
            Compare lists
          </button>
          <span role="status">Four pairs to compare.</span>
        </div>
      )}
    </div>
  );
}

const series = [
  ["Planned", [8, 16, 24, 31, 43, 53], "#2e578d"],
  ["Earned", [7, 17, 22, 29, 31, 35], "#007456"],
  ["Spent", [6, 15, 23, 33, 46, 64], "#26332f"],
];
function Health({ demo }) {
  return (
    <div className="health">
      <div className="legend">
        {series.map(([name, , color]) => (
          <b style={{ color }} key={name}>
            {name}
          </b>
        ))}
      </div>
      {demo && (
        <div className="health-rows">
          {series[0][1].map((_, i) => (
            <div key={i}>
              {series.map(([name, values, color]) => (
                <span
                  key={name}
                  style={{ "--length": values[i] * 1.4 + "%", "--bar": color }}
                >
                  {values[i]}
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="chart">
        <svg
          viewBox="0 0 300 108"
          role="img"
          aria-label="Spending rises above plan while earned value falls behind."
        >
          <path d="M5 26H295M5 61H295M5 96H295" fill="none" stroke="#ceded8" />
          <path d="M280 17V54" stroke="#b85d14" strokeWidth="9" opacity=".35" />
          {series.map(([name, values, color], n) => (
            <polyline
              key={name}
              points={values
                .map((v, i) => [10 + i * 54, 99 - v * 1.32].join(","))
                .join(" ")}
              fill="none"
              strokeWidth="3"
              stroke={color}
              strokeDasharray={n === 0 ? "6 4" : undefined}
            />
          ))}
        </svg>
        {demo && <span className="people">Site · Cost · Planning</span>}
      </div>
      {demo && (
        <div className="demo-control">
          <label>
            Rows → Bars → Trends
            <input
              aria-label="Report detail"
              type="range"
              min="0"
              max="2"
              defaultValue="0"
            />
          </label>
          <span role="status">
            Six weeks of cumulative values in the same unit.
          </span>
        </div>
      )}
    </div>
  );
}

const demos = {
  "payroll-to-ledger": Payroll,
  "matching-desk": Matching,
  "project-health": Health,
};

export default function ProjectArt({ item, demo = false }) {
  const Route = demos[item.id];
  return (
    <div
      className="route"
      data-demo={demo && Route ? item.id : undefined}
      style={{ viewTransitionName: Route ? item.id : undefined }}
    >
      {Route ? (
        <Route demo={demo} />
      ) : (
        <div className="example-table">
          {item.example.map((text, i) => (
            <span key={i}>{text}</span>
          ))}
        </div>
      )}
    </div>
  );
}
