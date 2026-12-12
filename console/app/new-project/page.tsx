import Link from 'next/link';
import NewProjectFlow from '@/app/components/NewProjectFlow';

export const dynamic = 'force-dynamic';

export default function NewProjectPage() {
  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex items-center gap-3 px-5 h-[52px] border-b border-neutral-16 bg-neutral-2/90 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="text-body-sm text-sisyphus-500 hover:underline">← Σήμερα</Link>
        <span className="font-semibold">Νέο έργο — σχέδιο, πρόταση πελάτη & mockup</span>
      </header>
      <NewProjectFlow />
    </main>
  );
}
