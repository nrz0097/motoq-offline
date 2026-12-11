"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { PageWaveBackground } from "@/components/page-wave-background";
import { Wrench, ShieldCheck, Bell, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const ONBOARD_KEY = "motoq_onboarded";
const SPLASH_SESSION_KEY = "motoq_splash_shown";

const SLIDES = [
  {
    id: 1,
    badge: "Garasi Digital",
    title: "Kelola Kendaraan dalam Satu Tempat",
    description:
      "Pantau data unit, odometer terkini, hingga identitas STNK & nomor rangka dengan rapi.",
    icon: null, // Uses MotoQ Logo
  },
  {
    id: 2,
    badge: "Perawatan Terjadwal",
    title: "Catat Servis & Pengingat Otomatis",
    description:
      "Atur kategori servis, target interval kilometer, serta push notification lokal sesuai jadwal Anda.",
    icon: Wrench,
  },
  {
    id: 3,
    badge: "Brankas & Privasi",
    title: "Dokumen Aman, Pengingat Tepat Waktu",
    description:
      "Simpan salinan STNK, SIM, dan pajak kendaraan lengkap dengan pengingat mulai H-30 hingga Hari H.",
    icon: ShieldCheck,
  },
];

export function SplashAndOnboarding() {
  const [phase, setPhase] = useState<"splash" | "onboard" | "done">("done");
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const alreadyShownSplash = sessionStorage.getItem(SPLASH_SESSION_KEY) === "true";
    const alreadyOnboarded = localStorage.getItem(ONBOARD_KEY) === "true";

    if (alreadyShownSplash && alreadyOnboarded) {
      setPhase("done");
      return;
    }

    if (!alreadyShownSplash) {
      setPhase("splash");
      sessionStorage.setItem(SPLASH_SESSION_KEY, "true");

      const timer = setTimeout(() => {
        if (!alreadyOnboarded) {
          setPhase("onboard");
        } else {
          setIsFadingOut(true);
          setTimeout(() => setPhase("done"), 250);
        }
      }, 950);

      return () => clearTimeout(timer);
    }

    if (!alreadyOnboarded) {
      setPhase("onboard");
    }
  }, []);

  const finishOnboarding = () => {
    localStorage.setItem(ONBOARD_KEY, "true");
    setIsFadingOut(true);
    setTimeout(() => setPhase("done"), 220);
  };

  const handleNext = () => {
    if (slideIndex < SLIDES.length - 1) {
      setSlideIndex((prev) => prev + 1);
    } else {
      finishOnboarding();
    }
  };

  if (phase === "done") return null;

  if (phase === "splash") {
    return (
      <div
        className={cn(
          "fixed inset-0 z-[90] mx-auto max-w-[480px] bg-[#FDFDFD] flex flex-col items-center justify-center transition-opacity duration-200",
          isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
        )}
      >
        <div className="flex flex-col items-center gap-3 animate-in fade-in duration-300">
          <div className="w-24 h-24 rounded-3xl bg-white shadow-[0_8px_30px_rgba(11,47,27,0.08)] border border-slate-100 overflow-hidden flex items-center justify-center p-2">
            <Image
              src="/logo-motoq.png"
              alt="MotoQ"
              width={88}
              height={88}
              className="w-full h-full object-contain"
              priority
            />
          </div>
          <div className="text-center space-y-0.5">
            <p className="text-lg font-black tracking-tight text-slate-900">
              Moto<span className="text-emerald-500">Q</span>
            </p>
            <p className="text-[11px] font-medium text-slate-400">
              Garasi Digital Pintar
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentSlide = SLIDES[slideIndex];
  const SlideIcon = currentSlide.icon;
  const isLast = slideIndex === SLIDES.length - 1;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[90] mx-auto max-w-[480px] bg-[#FDFDFD] text-slate-900 px-6 pt-8 pb-10 flex flex-col justify-between overflow-hidden transition-opacity duration-200",
        isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      )}
    >
      <PageWaveBackground />

      {/* Top Skip Action */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="text-sm font-black tracking-tight text-slate-900">
          Moto<span className="text-emerald-500">Q</span>
        </span>
        {!isLast && (
          <button
            type="button"
            onClick={finishOnboarding}
            className="text-xs font-semibold text-slate-400 hover:text-slate-700 px-2 py-1 transition-colors"
          >
            Lewati
          </button>
        )}
      </div>

      {/* Center Slide Illustration & Copy */}
      <div className="relative z-10 flex flex-col items-center text-center space-y-6 my-auto">
        <div className="w-32 h-32 rounded-[32px] bg-white border border-slate-100 shadow-[0_12px_35px_rgba(11,47,27,0.07)] flex items-center justify-center p-4">
          {SlideIcon ? (
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              {slideIndex === 1 ? (
                <div className="relative">
                  <SlideIcon className="w-8 h-8 stroke-[2px]" />
                  <Bell className="w-4 h-4 text-emerald-500 absolute -top-1.5 -right-2" />
                </div>
              ) : (
                <SlideIcon className="w-8 h-8 stroke-[2px]" />
              )}
            </div>
          ) : (
            <Image
              src="/logo-motoq.png"
              alt="MotoQ"
              width={96}
              height={96}
              className="w-full h-full object-contain"
              priority
            />
          )}
        </div>

        <div className="space-y-2.5 max-w-[300px]">
          <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-3 py-1 rounded-full">
            {currentSlide.badge}
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight leading-snug">
            {currentSlide.title}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {currentSlide.description}
          </p>
        </div>
      </div>

      {/* Bottom Dots & Primary CTA */}
      <div className="relative z-10 space-y-5">
        <div className="flex items-center justify-center gap-1.5">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={cn(
                "h-1.5 rounded-full transition-all duration-200",
                slideIndex === idx
                  ? "w-6 bg-[#0B2F1B]"
                  : "w-1.5 bg-slate-200 hover:bg-slate-300"
              )}
            />
          ))}
        </div>

        <Button
          type="button"
          onClick={handleNext}
          className="w-full h-12 rounded-2xl bg-[#0B2F1B] hover:bg-[#072012] text-white text-xs font-bold shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 active:scale-[0.98] transition-[color,background-color,border-color,transform] duration-150"
        >
          <span>{isLast ? "Mulai Sekarang" : "Lanjut"}</span>
          <ArrowRight className="w-4 h-4 text-emerald-400" />
        </Button>
      </div>
    </div>
  );
}

