// Bildirishnomalar: yangisi birinchi; hammasini o'qilgan deb belgilash
import { fdate } from '@/utils/formatters';
import { save, store } from '@/services/store';
import { useRefresh } from '@/hooks/useRefresh';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHead } from '@/components/common/PageHead';

type Note = { id: number; text: string; read?: boolean; _createdAt?: string };

export function NotificationsPage() {
  const refresh = useRefresh();
  const all = (store.data.notifications || []) as unknown as Note[];
  const readAll = async () => { for (const n of all.filter(x => !x.read)) await save('notifications', { ...n, read: true }); refresh(); };
  return (
    <>
      <PageHead title="Bildirishnomalar">
        <Button onClick={readAll}>Hammasini o'qilgan deb belgilash</Button>
      </PageHead>
      <Card>
        {all.length ? all.slice().reverse().map(n => (
          <div key={n.id} className={`border-b border-line px-1 py-3 ${n.read ? 'text-muted' : 'font-semibold'}`}>
            {`${n.text} `}<small className="font-normal text-muted">{`· ${fdate(n._createdAt)}`}</small>
          </div>
        )) : <div className="p-6.5 text-center text-muted">Xabarlar yo'q</div>}
      </Card>
    </>
  );
}
