import { Icon } from './ui';
/** Η γραμμή βημάτων ενός οδηγού: πού είσαι και τι μένει. */
export default function Steps({ steps, at }: { steps: string[]; at: number }) {
  return (
    <ol className="flex flex-wrap gap-x-2 gap-y-2 mb-5" aria-label="Βήματα">
      {steps.map((s, i) => (
        <li key={s} aria-current={i === at ? 'step' : undefined} className={`flex items-center gap-2 rounded-full pl-1 pr-3 py-1 text-caption font-semibold ${i === at ? 'bg-sisyphus-50 text-sisyphus-700' : i < at ? 'text-success-500' : 'text-neutral-60'}`}>
          <span className={`grid place-items-center w-6 h-6 rounded-full ${i === at ? 'bg-sisyphus-600 text-white' : i < at ? 'bg-success-50' : 'bg-neutral-10'}`}>{i < at ? <Icon name="check" size={12} /> : i + 1}</span>{s}
        </li>))}
    </ol>
  );
}
