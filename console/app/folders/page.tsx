import Link from 'next/link';
import { listLocalFolders } from '@/lib/folders';
import FolderBrowser from '@/app/components/FolderBrowser';

export const dynamic = 'force-dynamic';

export default function FoldersPage() {
  const folders = listLocalFolders().map((f) => ({ repo: f.repo, folder: f.folder, analyzed: f.analyzed, pmsId: f.pmsId, pmsName: f.pmsName }));
  return (
    <main className="min-h-screen bg-neutral-4">
      <header className="flex items-center gap-3 px-5 h-12 border-b border-neutral-16 bg-neutral-2/90 backdrop-blur sticky top-0 z-10">
        <Link href="/" className="text-body-sm text-sisyphus-500 hover:underline">← Console</Link>
        <span className="font-semibold">📁 Folders — ανάλυση · PMS · files · νέο αίτημα</span>
      </header>
      <div className="max-w-6xl mx-auto px-5 py-5">
        <p className="text-caption text-neutral-60 mb-4">Διάλεξε φάκελο → <b>Ανάλυσε</b> (τι κάνει + reusable → μνήμη) → σύνδεσε/φτιάξε <b>PMS project</b> → ρίξε <b>files</b> → <b>ζήτα κάτι νέο</b>.</p>
        <FolderBrowser folders={folders} />
      </div>
    </main>
  );
}
