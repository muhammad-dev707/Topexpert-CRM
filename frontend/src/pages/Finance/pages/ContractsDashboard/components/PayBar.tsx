// To'lov foizi chizig'i: ≥40% yashil, ≥25% sariq, qolgani qizil; jadvalda yonida foiz yoziladi
const tone = (p: number) => (p >= 0.4 ? 'bg-ok' : p >= 0.25 ? 'bg-fin-salary' : 'bg-bad');

export function PayBar({ p, block = false }: { p: number; block?: boolean }) {
  const bar = (
    <div className={`h-1.5 overflow-hidden rounded-fin-bar bg-fin-track align-middle ${block ? 'mx-0 mt-2 mb-0 block w-full' : 'mr-1.5 inline-block w-fin-bar'}`}>
      <i className={`block h-full rounded-fin-bar ${tone(p)}`} style={{ width: `${Math.min(100, Math.round(p * 100))}%` }} />
    </div>
  );
  // ko'rsatkich kartasida foiz yozuvi ko'rinmaydi (eski .kpi .cd-bar+small)
  return block ? <>{bar}<small className="hidden">{`${Math.round(p * 100)}%`}</small></> : <>{bar}<small>{`${Math.round(p * 100)}%`}</small></>;
}
