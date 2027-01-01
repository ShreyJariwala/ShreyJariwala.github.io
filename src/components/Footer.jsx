import { appPages } from "../data/catalogue";

export default function Footer() {
  return (
    <footer className="page-width">
      <span>
        <svg viewBox="0 0 62 36" aria-hidden="true">
          <path d="M1 33h60M4 33V22h7v11m4 0V14h7v19m4 0 4-19q-8-4 0-5l1-8 1 8q8 1 0 5l4 19m2 0v-7q10-18 20 0v7M38 26h20" />
        </svg>
        Made in Toronto
      </span>
      <span>
        <svg viewBox="0 0 62 36" aria-hidden="true">
          <path d="M1 33q5-3 10 0t10 0 10 0 10 0 10 0 10 0M2 26h58M17 3v27M45 3v27M3 26 17 8l14 18L45 8l14 18M9 26l8-11 8 11m12 0 8-11 8 11" />
        </svg>
        Rooted in Surat
      </span>
      {appPages.map((page) => (
        <a key={page.id} href={page.href}>
          {page.label}
        </a>
      ))}
      <a href="/marks/credits.txt">Credits</a>
    </footer>
  );
}
