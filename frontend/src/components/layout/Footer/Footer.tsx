// Pastki qator: texnik yordam va dastur nomi.
// «footer» klassi — faqat belgi: dars jadvali (Schedule/Timetable/TimeGrid) balandlikni hisoblashda shu elementni topadi.
import { Icon } from '@/components/common/Icon';

export function Footer() {
  return (
    <div className="footer flex justify-between border-t border-line bg-white px-6 py-3.5 text-muted print:hidden">
      <span><Icon name="user" />{' Texnik yordam'}</span>
      <b className="text-primary">Topex CRM</b>
    </div>
  );
}
