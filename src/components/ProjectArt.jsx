const symbols = {
  "mapping-workbench": "M3 5h3c6 0 6 14 12 14h3m-4-4 4 4-4 4M3 19h3c6 0 6-14 12-14h3m-4-4 4 4-4 4",
  "powerbi-parkland": "M3 19V9h4v10zm7 0V3h4v16zm7 0V6h4v13z",
  "ptag-fm-utilization": "M12 2v10h10A10 10 0 1 1 12 2ZM16 2v6h6a9 9 0 0 0-6-6Z",
  "fox-air-ambulance": "M2 14v-3l8-5V3a2 2 0 0 1 4 0v3l8 5v3l-8-3v6l3 3v2l-5-1-5 1v-2l3-3v-6Z",
  "gia-lookup": "M2 9l5-6h10l5 6-10 12ZM2 9h20M12 21 8 9l4-6 4 6Z",
  "toronto-recreation": "M12 22s8-8 8-13a8 8 0 1 0-16 0c0 5 8 13 8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  "immigration-process": "M5 2h10l4 4v16H5ZM9 13l2 2 5-5",
  "power-query-toolkit": "M7 6l-5 6 5 6M17 6l5 6-5 6M10 21l4-18",
  "watch-automations": "M5 5h14v14H5ZM8 5V1h8v4M8 19v4h8v-4M12 8v4l3 2",
  "oauth-spec": "M5 10h14v11H5zm3 0V6a4 4 0 0 1 8 0v4m-4 4v3",
};

export default function ProjectArt({project, compact}) {
  const tall = project.flagship && !compact;
  return (
    <div aria-hidden="true" className={`project-art ${tall ? "min-h-[190px]" : "h-32"} ${project.tone === "fun" ? "personal" : ""}`}>
      {project.flagship ? (
        <div className="flex items-center text-blue font-display font-bold">
          <span className="system">UKG</span>
          <svg width="72" height="48" viewBox="0 0 72 48" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M0 16h70l-6-6M72 32H2l6 6" />
            <circle cx="24" cy="16" r="4" fill="#fefdfb" />
            <circle cx="48" cy="32" r="4" fill="#fefdfb" />
          </svg>
          <span className="system">NetSuite</span>
        </div>
      ) : (
        <svg width="38" height="38" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d={symbols[project.id]} />
        </svg>
      )}
      {!compact && <span className="absolute left-3.5 top-3 font-mono text-[10px] font-medium uppercase tracking-wider">{tall ? "Flagship" : project.status}</span>}
    </div>
  );
}
