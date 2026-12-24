// Tablar (.tabs / .tab): faol tab tagi asosiy rangda chiziladi
export interface TabItem<K extends string> {
  key: K;
  label: string;
}

export function Tabs<K extends string>({ items, value, onChange }: { items: TabItem<K>[]; value: K; onChange: (key: K) => void }) {
  return (
    <div className="mb-3.5 flex flex-wrap gap-1 border-b border-line">
      {items.map(t => (
        <div
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`cursor-pointer border-b-2 px-3.5 py-2.25 text-tab hover:text-primary ${
            t.key === value ? 'border-primary font-semibold text-primary' : 'border-transparent text-tab-ink'
          }`}
        >
          {t.label}
        </div>
      ))}
    </div>
  );
}
