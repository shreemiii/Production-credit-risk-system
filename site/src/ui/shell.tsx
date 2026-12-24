"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { REPOSITORY, TEAM } from "@/lib/risk";

const PAGES = [["/dashboard/", "Dashboard"], ["/method/", "How it works"]] as const;

export function Mark() {
  return (
    <svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#4a230a" stroke="#f0b45a" strokeWidth="2" />
      <path d="M12 29V18a8 8 0 0 1 16 0v11M9 29h22" fill="none" stroke="#f6d08c" strokeWidth="2.400" strokeLinecap="round" />
      <circle cx="20" cy="22" r="3" fill="#35c9bc" />
    </svg>
  );
}

export function Header() {
  const path = usePathname();
  return (
    <header className="site-header">
      <Link href="/" className="brand"><Mark /><span>Production Credit Risk</span></Link>
      <nav aria-label="Pages">
        {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{name}</Link>)}
        <a href={REPOSITORY}>Code</a>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wide">
        <div>
          <p className="brand"><Mark /><span>Production Credit Risk</span></p>
          <p>A group project by {TEAM.slice(0, -1).join(", ")} and {TEAM.at(-1)}.</p>
        </div>
        <p className="fine">
          Built on a 5,000-applicant sample of the Home Credit Default Risk data from Kaggle, plus 2,000 applicants replayed as live traffic. The site holds totals only, never applicant records. This is a
          student project, not a lending service, and it should not be used to make credit decisions.
        </p>
      </div>
    </footer>
  );
}
