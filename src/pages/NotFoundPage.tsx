import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  const { language } = usePreferences();

  return (
    <section className="max-w-lg mx-auto my-12 border border-[#454545] bg-[#1B1C1F] rounded-[2px] p-8 sm:p-10 text-center space-y-5">
      <div className="mx-auto w-12 h-12 flex items-center justify-center border border-[#C6FF00]/60 bg-[#26272B] rounded-[2px] text-[#C6FF00]">
        <Compass className="w-6 h-6" strokeWidth={1.8} />
      </div>

      <div className="space-y-2">
        <p className="font-mono text-xs tracking-widest text-[#C6FF00]">ERROR 404</p>
        <h1 className="text-2xl font-bold text-[#F5F5F5]">
          {language === 'en' ? 'Page not found' : 'ไม่พบหน้าที่คุณต้องการ'}
        </h1>
        <p className="text-sm text-[#A0A0A5] leading-relaxed">
          {language === 'en'
            ? 'The address you entered may have moved or does not exist.'
            : 'ลิงก์ที่คุณเปิดอาจถูกย้ายหรือไม่มีอยู่ในระบบ BODY LAB'}
        </p>
      </div>

      <div className="pt-1 flex justify-center">
        <Link to="/">
          <Button variant="primary" size="md">
            <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={2.1} />
            <span>
              {language === 'en' ? 'Back to Dashboard' : 'กลับสู่หน้าหลัก'}
            </span>
          </Button>
        </Link>
      </div>
    </section>
  );
}
