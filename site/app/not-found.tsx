import Link from "next/link";

export default function NotFound() {
  return <header className="page-head wide"><h1>This page does not exist</h1><p>The dashboard is probably what you want. <Link href="/dashboard/">Open the dashboard</Link></p></header>;
}
