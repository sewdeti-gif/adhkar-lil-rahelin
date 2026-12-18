import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, RotateCcw, Share2, Download, Check } from "lucide-react";
import { Button } from "../components/ui/button";
import { ADHKAR, CLOSING, FINAL_DUA, OPENING } from "../data/adhkar";
import { countReading, freshProgress, nextReading, PROGRESS_KEY, restoreProgress } from "../lib/reading-progress";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "اذكروا موتاكم" },
      { name: "description", content: "لاتنسوا أمواتكم من الدعاء" },
      { property: "og:title", content: "اذكروا موتاكم" },
      { property: "og:description", content: "لاتنسوا أمواتكم من الدعاء" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const arabic = (value: number) => value.toLocaleString("ar");

function Index() {
  const [progress, setProgress] = useState(freshProgress);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    try { setProgress(restoreProgress(localStorage.getItem(PROGRESS_KEY))); } catch { /* Reading remains available when storage is blocked. */ }
    setReady(true);
    const capture = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", capture);
    return () => window.removeEventListener("beforeinstallprompt", capture);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch { setNotice("تعذر حفظ التقدم على هذا الجهاز."); }
  }, [progress, ready]);

  const { counts, step } = progress;
  const current = ADHKAR[step];
  const value = counts[step] ?? 0;
  const done = step >= ADHKAR.length;
  const opening = step === -1;
  const completed = counts.filter((count, i) => count === ADHKAR[i]?.count).length;

  const share = async () => {
    const url = new URL("/", window.location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: "اذكروا موتاكم", text: "لاتنسوا أمواتكم من الدعاء", url });
      else { await navigator.clipboard.writeText(url); setNotice("تم نسخ رابط التطبيق."); }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setNotice("تعذرت المشاركة؛ يمكنك نسخ الرابط من شريط العنوان.");
    }
  };

  const install = async () => {
    if (!installPrompt) {
      setNotice("من قائمة المتصفح، اختر «إضافة إلى الشاشة الرئيسية». على آيفون، افتح التطبيق في سفاري ثم اضغط مشاركة.");
      return;
    }
    try { await installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null); }
    catch { setNotice("يمكنك إضافة التطبيق إلى الشاشة الرئيسية من قائمة المتصفح."); }
  };

  const resetReading = () => {
    setProgress(freshProgress());
    setNotice("");
  };

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <header className="bg-primary px-5 pb-7 pt-7 text-center text-primary-foreground">
        <img src="/favicon.svg" alt="" className="mx-auto mb-3 size-12" />
        <h1 className="font-quran text-4xl font-bold text-gold">اذكروا موتاكم</h1>
        <p className="mt-3 text-base">لاتنسوا أمواتكم من الدعاء</p>
      </header>
      <main className="mx-auto max-w-xl px-5 pb-10 pt-6">
        <div className="mb-6 flex items-center justify-between border-b border-gold/30 pb-4">
          <p className="text-sm text-muted-foreground">{opening ? "الاستفتاح" : done ? "دعاء الرحمة والمغفرة" : `الذكر ${arabic(step + 1)} من ${arabic(ADHKAR.length)}`}</p>
          <div className="flex gap-1.5" aria-label="تقدم الورد">
            {ADHKAR.map((dhikr, i) => <span key={dhikr.title} title={dhikr.title} className={`h-1.5 w-5 rounded-full ${i < completed ? "bg-primary" : "bg-gold/30"}`} />)}
          </div>
        </div>
        {!ready ? <p className="py-8 text-center text-muted-foreground">جارٍ استعادة الورد…</p> : opening ? (
          <section className="text-center">
            <h2 className="mb-6 font-quran text-2xl font-bold text-primary">الاستفتاح</h2>
            <p className="whitespace-pre-line font-quran text-2xl leading-loose">{OPENING}</p>
            <Button size="lg" className="mt-8 min-w-40" onClick={() => setProgress(nextReading)}>بدء الورد</Button>
          </section>
        ) : !done && current ? (
          <section className="text-center">
            <div className="mb-5 flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
              <h2 className="font-quran text-2xl font-bold text-primary">{current.title}</h2>
              <p className="text-sm text-muted-foreground">العدد المطلوب: {arabic(current.count)}</p>
            </div>
            <p className="whitespace-pre-line font-quran text-2xl leading-loose">{current.text || "بانتظار إضافة نص صلاة الفاتح كاملًا."}</p>
            <Button
              onClick={() => setProgress(countReading)}
              disabled={!current.text || value >= current.count}
              aria-label={`عدّ ${current.title}`}
              className="mx-auto mt-7 flex size-32 flex-col gap-1 rounded-full border-2 border-gold text-primary-foreground shadow-sm motion-safe:transition-transform motion-safe:active:scale-95"
            >
              <span className="text-4xl font-bold tabular-nums" aria-live="polite">{arabic(value)}</span>
              <span className="text-sm">اضغط للعد</span>
              {value === current.count && <Check aria-hidden="true" />}
            </Button>
            <div className="mt-6 flex items-center justify-between">
              <Button variant="ghost" onClick={() => setProgress((p) => ({ ...p, step: p.step - 1 }))}><ArrowRight />السابق</Button>
              {value >= current.count && <Button variant="ghost" onClick={() => setProgress(nextReading)}>التالي</Button>}
            </div>
          </section>
        ) : (
          <section className="text-center">
            <h2 className="mb-5 font-quran text-2xl font-bold text-primary">دعاء الرحمة والمغفرة</h2>
            <Button variant="outline" className="mb-6 max-w-full whitespace-normal text-primary" onClick={resetReading}><RotateCcw />إعادة الورد من البداية</Button>
            <p className="whitespace-pre-line font-quran text-2xl leading-loose">{FINAL_DUA}</p>
            <div className="mt-8 border-t border-gold/30 pt-6">
              <p className="font-quran text-xl leading-loose text-primary">{CLOSING}</p>
              <Button variant="ghost" className="mt-4" onClick={() => setProgress((p) => ({ ...p, step: ADHKAR.length - 1 }))}><ArrowRight />الرجوع إلى الورد</Button>
            </div>
          </section>
        )}
        <footer className="mt-8 border-t border-gold/30 pt-5 text-center">
          <Button variant="outline" className="max-w-full whitespace-normal text-primary" onClick={resetReading}><RotateCcw />تصفير العدادات وإعادة القراءة</Button>
          <div className="mt-4 flex justify-center gap-3">
            <Button variant="ghost" onClick={share}><Share2 />مشاركة</Button>
            <Button variant="ghost" onClick={install}><Download />تثبيت التطبيق</Button>
          </div>
          {notice && <p role="status" className="mt-3 text-sm leading-relaxed text-muted-foreground">{notice}</p>}
        </footer>
      </main>
    </div>
  );
}