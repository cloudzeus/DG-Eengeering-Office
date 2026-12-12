'use client';
// Το μόνο client κομμάτι του μενού: ξέρει σε ποια σελίδα είσαι.
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function NavLink({ href, also = [], className, on, children }: { href: string; also?: string[]; className: string; on: string; children: React.ReactNode }) {
  const p = usePathname();
  const active = href === '/' ? p === '/' : [href, ...also].some((h) => p === h || p.startsWith(h + '/'));
  return <Link href={href} aria-current={active ? 'page' : undefined} className={`${className} ${active ? on : ''}`}>{children}</Link>;
}
