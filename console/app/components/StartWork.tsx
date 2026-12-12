'use client';
// «Ξεκίνα κάτι νέο»: γράφεις τι θέλεις, διαλέγεις έργο και ανοίγει η ανάθεση στην ομάδα με το κείμενο έτοιμο.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { btnPrimary, field, Icon } from './ui';

const NEW = '__new__';
export default function StartWork({ projects }: { projects: { repo: string; name: string }[] }) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [repo, setRepo] = useState(projects[0]?.repo ?? NEW);
  const [err, setErr] = useState(false);

  function go(e: React.FormEvent) {
    e.preventDefault();
    if (repo === NEW) return router.push('/new-project');
    if (!text.trim()) return setErr(true);
    router.push(`/pm/${encodeURIComponent(repo)}?brief=${encodeURIComponent(text.trim().slice(0, 2000))}`);
  }

  return (
    <form onSubmit={go} className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <label className="grid grid-cols-[minmax(0,1fr)] gap-2">
        <span className="flex items-center gap-2 text-body font-semibold"><Icon name="plus" size={18} />Ξεκίνα κάτι νέο</span>
        <textarea value={text} onChange={(e) => { setText(e.target.value); setErr(false); }} rows={2} aria-invalid={err} aria-describedby="start-hint"
          placeholder="Οι πελάτες να πληρώνουν και με IRIS στο eshop" className={`${field} resize-y`} />
      </label>
      {err && <p role="alert" className="text-danger-500">Γράψε πρώτα τι θέλεις να γίνει</p>}
      <div className="flex flex-wrap gap-2">
        <select aria-label="Έργο" value={repo} onChange={(e) => setRepo(e.target.value)} className={`${field} min-w-0 flex-1 basis-56 !w-auto`}>
          {projects.map((p) => <option key={p.repo} value={p.repo}>{p.name}</option>)}
          <option value={NEW}>Νέο έργο</option>
        </select>
        <button type="submit" className={`${btnPrimary} max-sm:w-full`}>{repo === NEW ? 'Στήσε νέο έργο' : 'Δώσ’ το στην ομάδα'}</button>
      </div>
      <p id="start-hint" className="text-caption text-neutral-60">Ανοίγει το έργο με το κείμενό σου έτοιμο. Εκεί βλέπεις το σχέδιο της ομάδας πριν δημιουργηθεί οποιαδήποτε εργασία στο DGproject</p>
    </form>
  );
}
