import { Mark } from "./Mark";
const symbols = {
  "fox-air-ambulance": "M2 14v-3l8-5V3a2 2 0 0 1 4 0v3l8 5v3l-8-3v6l3 3v2l-5-1-5 1v-2l3-3v-6Z",
  "toronto-recreation": "M12 22s8-8 8-13a8 8 0 1 0-16 0c0 5 8 13 8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  "immigration-process": "M5 2h10l4 4v16H5ZM9 13l2 2 5-5",
};

const productMarks = {
  "mapping-workbench": ["UKG Ready", "NetSuite"],
  "powerbi-parkland": ["Power BI"],
  "ptag-fm-utilization": ["Power BI", "Power Query M"],
  "gia-lookup": ["Google Apps Script"],
  "power-query-toolkit": ["Power Query M"],
  "watch-automations": ["Apple Watch", "iOS Shortcuts", "Scriptable"],
  "oauth-spec": ["OAuth 2.0", "JWT · ES256"],
};

export default function ProjectArt({project, compact}) {
  const tall = project.flagship && !compact;
  return (
    <div aria-hidden="true" className={`project-art ${tall ? "min-h-[190px]" : "h-32"} ${project.tone === "fun" ? "personal" : ""}`}>
      {project.flagship ? (
        <div className="flex items-center text-blue font-display font-bold">
          <span className="system"><Mark name="UKG Ready" size={30}/>UKG</span>
          <svg width="72" height="48" viewBox="0 0 72 48" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M0 16h70l-6-6M72 32H2l6 6" />
            <circle cx="24" cy="16" r="4" fill="#fefdfb" />
            <circle cx="48" cy="32" r="4" fill="#fefdfb" />
          </svg>
          <span className="system"><Mark name="NetSuite" size={30}/>NetSuite</span>
        </div>
      ) : productMarks[project.id] ? (
        <div className="flex gap-4">{productMarks[project.id].map(name => <Mark key={name} name={name} size={42}/>)}</div>
      ) : (
        <svg width="38" height="38" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d={symbols[project.id]} />
        </svg>
      )}
      {!compact && <span className="absolute left-3.5 top-3 font-mono text-[10px] font-medium uppercase tracking-wider">{tall ? "Flagship" : project.status}</span>}
    </div>
  );
}
