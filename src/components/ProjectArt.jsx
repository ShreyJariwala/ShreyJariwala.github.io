import { Mark } from "./Mark";

export default function ProjectArt({ item }) {
  const marks = item.marks ?? item.tech.slice(0, 2);
  const payroll = item.id === "payroll-to-ledger";
  return (
    <div
      className="project-art"
      role="img"
      aria-label={
        payroll
          ? "UKG Ready and NetSuite exchange payroll data"
          : marks.join(" and ")
      }
      style={{
        viewTransitionName: item.place === "lead" ? item.id : undefined,
      }}
    >
      {payroll ? (
        <div className="systems">
          <span>
            <Mark name={marks[0]} size={30} />
            UKG
          </span>
          <svg
            width="72"
            height="48"
            viewBox="0 0 72 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M0 16h70l-6-6M72 32H2l6 6" />
            <circle cx="24" cy="16" r="4" fill="#fefdfb" />
            <circle cx="48" cy="32" r="4" fill="#fefdfb" />
          </svg>
          <span>
            <Mark name={marks[1]} size={30} />
            NetSuite
          </span>
        </div>
      ) : (
        marks.map((name) => (
          <Mark
            key={name}
            name={name}
            size={item.place === "index" ? 30 : 42}
          />
        ))
      )}
    </div>
  );
}
