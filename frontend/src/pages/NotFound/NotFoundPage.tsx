// 404 — sahifa topilmadi
import { ButtonLink } from '@/components/common/Button';
import { Card } from '@/components/common/Card';

export function NotFoundPage() {
  return (
    <Card className="p-15 text-center">
      <h2 className="m-0 text-display text-head">404</h2>
      <p className="text-muted">Sahifa topilmadi</p>
      <ButtonLink variant="primary" href="#/">Bosh sahifa</ButtonLink>
    </Card>
  );
}
