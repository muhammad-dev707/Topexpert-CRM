// Sahifa chizilayotganda xato chiqsa — #view ichida «Xatolik» kartasi
import type { RouteParams } from '@/utils/reactPage';
import { Card } from '@/components/common/Card';

export function RouteError({ message }: { message: string; params?: RouteParams }) {
  return (
    <Card>
      <h3>Xatolik</h3>
      <p className="text-bad">{message}</p>
    </Card>
  );
}
