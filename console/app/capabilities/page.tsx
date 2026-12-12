import Link from 'next/link';
import fs from 'node:fs';
import path from 'node:path';
import CapabilitiesView from '@/app/components/CapabilitiesView';

export const dynamic = 'force-dynamic';
const OFFICE = process.env.OFFICE_ROOT || path.resolve(process.cwd(), '..');

export default function CapabilitiesPage() {
  let skills: any[] = [];
  try { skills = JSON.parse(fs.readFileSync(path.join(OFFICE, 'registry/skills.json'), 'utf8')).skills || []; } catch {}
  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex items-center gap-3 px-5 h-[52px] border-b border-neutral-16 bg-neutral-2/90 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="text-body-sm text-sisyphus-500 hover:underline">← Σήμερα</Link>
        <span className="font-semibold">Δυνατότητες — skills, design systems, εργαλεία</span>
        <span className="ml-auto text-caption text-neutral-60">{skills.length} στη μνήμη</span>
      </header>
      <div className="max-w-4xl mx-auto px-5 py-5">
        <p className="text-caption text-neutral-60 mb-4">Όλα όσα ξέρει η εφαρμογή να κάνει — μέρος της μνήμης, διαθέσιμα στους agents και στις ροές (πρόταση, mockup, γραφήματα, video).</p>
        <CapabilitiesView skills={skills} />
      </div>
    </main>
  );
}
