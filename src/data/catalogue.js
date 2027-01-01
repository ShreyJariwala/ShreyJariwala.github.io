// Public URLs are stable. Keep demonstrations fictional and results qualitative.
export const catalogue = [
  {
    id: "kindling",
    kind: "tool",
    place: "lead",
    status: "Use it",
    title: "Kindling",
    tagline: "Personal idea library",
    audience: "People collecting ideas",
    summary:
      "Keep links, screenshots and notes together. Find an idea by topic or rediscover one you saved months ago.",
    icon: "/kindling/icon.png",
    artwork: "/images/kindling.webp",
    folders: ["kindling", "public/kindling"],
    tech: ["JavaScript"],
  },
  {
    id: "crew-scheduling",
    kind: "tool",
    place: "lead",
    status: "Use it",
    title: "Pilot duty check",
    tagline: "MEDEVAC duty & rest",
    audience: "Air medical transport",
    summary:
      "Check a Canadian MEDEVAC pilot’s planned duty, rest and flight hours against CARs limits. See which constraints need operator review.",
    icon: "/crew-scheduling/icon.svg",
    artwork: "/images/pilot-duty.webp",
    folders: ["crew-scheduling", "public/crew-scheduling"],
    tech: ["JavaScript"],
  },
  {
    id: "toronto-recreation",
    kind: "tool",
    place: "lead",
    status: "Use it",
    title: "Toronto recreation map",
    tagline: "Parks & programs",
    audience: "Toronto residents",
    summary:
      "Find a pool, a pickleball court or a drop-in skate near you. Browse Toronto parks, compare schedules and save favourite spots.",
    icon: "/toronto-recreation/icon.svg",
    artwork: "/images/toronto-recreation.webp",
    folders: ["toronto-recreation", "public/toronto-recreation"],
    tech: ["JavaScript"],
  },
  {
    id: "immigration-steps",
    kind: "placeholder",
    place: "placeholder",
    title: "Immigration step finder",
    audience: "Newcomers to Canada",
    summary: "What happens next, and in what order.",
  },
  {
    id: "payroll-to-ledger",
    marks: ["UKG Ready", "NetSuite"],
    kind: "story",
    place: "lead",
    title: "Payroll to ledger",
    summary:
      "Payroll entries arrive in the finance system already matched to the right place.",
    audience: "Finance and payroll teams",
    year: "2024–2025",
    tech: ["NetSuite", "UKG Ready", "SuiteTalk"],
    result:
      "Payroll can keep the labels people recognize. Finance receives separate ledger fields, so reviewers can focus on exceptions instead of retyping every line.",
    method: [
      [
        "Separate the fields",
        "A payroll label can describe a project, a team and a task in one string. The ledger needs those as separate values. I mapped each part to its corresponding field and kept the original label for reconciliation.",
      ],
      [
        "Check before posting",
        "The integration reads payroll records through an API and prepares the ledger entries. A missing match needs review before posting. Comparing the totals on both sides makes it possible to spot a missing or duplicated row.",
      ],
    ],
  },
  {
    id: "matching-desk",
    marks: ["UKG Ready", "NetSuite"],
    kind: "story",
    place: "lead",
    title: "The matching desk",
    summary:
      "Likely matches between two systems line up by themselves. A person settles the close calls.",
    audience: "Finance operations",
    year: "2025",
    tech: ["SuiteScript", "NetSuite", "UKG Ready"],
    result:
      "A reviewer starts with likely pairs side by side. They can accept or reject the uncertain ones without hunting through two exports.",
    method: [
      [
        "Find candidates",
        "When records don’t share an identifier, a small spelling change can hide a good match. I used text similarity to rank possible pairs and a confidence threshold to separate clear matches from close calls.",
      ],
      [
        "Keep the decision visible",
        "A review screen shows both records together. Approved matches go back to the system through its API. Rejecting a suggestion leaves the records separate.",
      ],
    ],
  },
  {
    id: "project-health",
    marks: ["Power BI"],
    kind: "story",
    place: "lead",
    title: "Project health at a glance",
    summary:
      "Field progress, hours and cost in one view for the people deciding what happens next.",
    audience: "A client in oil refining",
    year: "2024–2025",
    tech: ["Power BI", "DAX", "EVM", "Star schema"],
    result:
      "Field leads and planners can see where cost is pulling ahead of completed work and decide together which activities to check.",
    method: [
      [
        "Use a common unit",
        "A percentage complete and a total cost can’t be compared directly. Earned value translates completed work into its budgeted value. That puts progress, planned work and spending on a common scale.",
      ],
      [
        "Find the gap",
        "I organized the model around activities and reporting periods. Measures accumulate planned, earned and actual cost over time. A gap suggests a question for the team, not a diagnosis.",
      ],
    ],
  },
  {
    id: "diamond-reports",
    marks: ["Google Apps Script"],
    kind: "story",
    place: "supporting",
    title: "Diamond reports in a spreadsheet",
    summary: "Paste report numbers and the grading details fill in.",
    audience: "A diamond trader",
    year: "2024",
    tech: ["Google Apps Script", "JavaScript"],
    result:
      "The trader starts with a column of report numbers and gets the corresponding grading details in the same spreadsheet.",
    method: [
      [
        "Look up a batch",
        "I added a menu to the sheet. A script reads the selected report numbers, requests the grading details and writes the returned fields into the matching rows. Keeping the report number beside each result makes it easy to check the source.",
      ],
    ],
    example: [
      "Report",
      "Shape",
      "Colour",
      "DEMO-A",
      "Oval",
      "G",
      "DEMO-B",
      "Round",
      "H",
    ],
  },
  {
    id: "team-capacity",
    marks: ["Power BI", "Power Query M"],
    kind: "story",
    place: "supporting",
    title: "Who is busy, and on what",
    summary: "Staffing and pricing conversations start from the same picture.",
    audience: "Leadership and sales",
    year: "2023–2025",
    tech: ["Power BI", "Power Query M", "RLS"],
    result:
      "The people planning assignments can see how a team’s time is divided before committing to more work.",
    method: [
      [
        "Group the work",
        "I grouped time by service line and engagement type, then built reporting views for different audiences. A team lead can follow a total back to its categories and see how much time is already committed.",
      ],
    ],
    example: [
      "Team",
      "Project",
      "Internal",
      "Cedar",
      "24 h",
      "8 h",
      "Willow",
      "18 h",
      "12 h",
    ],
  },
  {
    id: "power-query-helpers",
    marks: ["Power Query M"],
    kind: "story",
    place: "supporting",
    title: "Power Query helpers",
    summary: "Small functions that tidy messy text and email columns.",
    audience: "Analysts",
    year: "2024–2025",
    tech: ["Power Query M", "Excel"],
    status: "Open source",
    source: "https://github.com/ShreyJariwala/PowerQuery",
    result:
      "An analyst can reuse the same cleaning rules each time an export arrives.",
    method: [
      [
        "Clean on refresh",
        "I put the repeated text and email transformations into Power Query functions. Apply a function to a column once and refresh the query when the next file arrives. Keeping the rules together makes changes easier to check.",
      ],
    ],
    example: [
      "Input",
      "Rule",
      "Result",
      "  Fern  ",
      "Trim",
      "Fern",
      "OAK",
      "Lowercase",
      "oak",
    ],
  },
  {
    id: "watch-shortcuts",
    marks: ["Apple Watch", "iOS Shortcuts", "Scriptable"],
    kind: "story",
    place: "index",
    title: "Watch and phone shortcuts",
    summary: "Including one that notices when the car keys get left behind.",
    audience: "Just me",
    year: "2026",
    tech: ["iOS Shortcuts", "Scriptable"],
  },
  // The former standalone integration specification remains hidden pending review.
].map((item) => ({
  status: item.kind === "placeholder" ? "In the workshop" : "Built",
  tech: [],
  ...item,
  href:
    item.kind === "tool"
      ? `/${item.id}/`
      : ["lead", "supporting"].includes(item.place)
        ? `/work/${item.id}/`
        : null,
}));

export const tools = catalogue
  .filter((item) => item.kind === "tool")
  .sort(
    (a, b) => Number(b.status === "Use it") - Number(a.status === "Use it"),
  );
// Standalone pages for apps published elsewhere, such as an App Store privacy policy.
// Each has its own folder at the address below and is linked from the site footer.
export const appPages = [
  {
    id: "tiny-lab-privacy",
    kind: "page",
    href: "/tiny-lab/privacy/",
    label: "Tiny Lab privacy",
    title: "Tiny Lab privacy and support",
    audience: "Tiny Lab for iPhone",
    summary:
      "Privacy policy and support for Tiny Lab, an iPhone app. What stays on your iPhone, what reaches the developer and how to get help.",
  },
];
export const stories = catalogue.filter(
  (item) => item.kind === "story" && item.href,
);
