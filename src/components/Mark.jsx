import {
  Network, ScanSearch, Workflow, Database, ShieldCheck, ChartNoAxesCombined,
  Braces, GitMerge, Gauge, Cable, Calendar, SlidersHorizontal, MapPin,
  Landmark, Heart, Webhook, FileText, Blocks, Bug, Repeat2, Calculator,
} from "lucide-react";

const brands = {
  Visio: "visio.svg", R: "r-lang.svg", VBA: "excel.svg", "Oracle EPM": "oracle.svg",
  NetSuite: "netsuite.png", SuiteScript: "netsuite.png", SuiteTalk: "netsuite.png",
  Suitelet: "netsuite.png", Suitelets: "netsuite.png", "UKG Ready": "ukg.png",
  "Power BI": "powerbi.svg", "Power Query M": "powerquery.svg", "Excel": "excel.svg",
  "Power Apps": "powerapps.svg", "Power Automate": "powerautomate.svg",
  "Microsoft Entra ID": "entra.svg", SharePoint: "sharepoint.svg", "Azure DevOps": "azdev.svg",
  "Google Apps Script": "apps.png", "Apps Script": "apps.png", UrlFetchApp: "apps.png",
  JavaScript: "js.svg", "Node.js": "node.svg", Scriptable: "scriptable.png",
  "iOS Shortcuts": "shortcuts.png", Shortcuts: "shortcuts.png", "Apple Watch": "apple.svg",
  "OAuth 2.0": "oauth.svg", "OAuth 2.0 M2M": "oauth.svg", "JWT · ES256": "jwt.svg",
  "Open source": "github.svg", GitHub: "github.svg", LinkedIn: "linkedin.svg",
  Upwork: "upwork.svg", PMP: "pmi.png", CAPM: "pmi.png",
};

const concepts = {
  "Network traffic inspection": Network, "API discovery": ScanSearch, "Star schema": Database,
  "Deployment pipelines": Workflow, "Project controls": ChartNoAxesCombined, RLS: ShieldCheck,
  EVM: ChartNoAxesCombined, DAX: Calculator, "GL mapping": GitMerge, "Fuzzy match": ScanSearch,
  "Confidence scoring": Gauge, PATCH: Cable, Scheduling: Calendar, Constraints: SlidersHorizontal,
  "Reverse-engineering": Braces, Mapping: MapPin, Civic: Landmark, Process: Workflow, Empathy: Heart,
  "Error handling": Bug, Reusable: Repeat2, Webhooks: Webhook, Spec: FileText, M2M: Network,
};

export function Mark({ name, size = 18 }) {
  const file = brands[name];
  if (file) return <img className="product-mark" src={`/marks/${file}`} width={size} height={size} alt="" />;
  const Symbol = concepts[name] || Blocks;
  return <Symbol className="concept-mark" aria-hidden="true" size={size} strokeWidth={1.7} />;
}

export function Skill({ name }) {
  return <span className="skill"><Mark name={name} />{name}</span>;
}
