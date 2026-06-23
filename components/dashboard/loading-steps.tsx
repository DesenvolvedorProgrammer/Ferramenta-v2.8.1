"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Sparkles } from "lucide-react";

const steps = [
  "Conectando ao Maps...",
  "Coletando empresas do nicho...",
  "Extraindo dados de contato...",
  "Verificando presença digital...",
  "Normalizando WhatsApp...",
  "Montando perfil comercial...",
];

export function LoadingSteps({ label }: { label: string }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStep((s) => (s + 1) % steps.length);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="glass-strong relative overflow-hidden rounded-3xl p-6 text-center md:p-10">
      <div className="pointer-events-none absolute -right-28 -top-28 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-8 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center justify-center py-8">
        <div className="relative mb-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-glow">
            <Sparkles className="h-8 w-8 animate-pulse text-white" />
          </div>
          <div className="absolute -inset-2 animate-ping rounded-2xl border border-indigo-500/20 opacity-30" />
        </div>
        <h3 className="mb-2 text-xl font-bold text-white">{label}</h3>
        <p className="mb-8 h-5 text-sm text-indigo-400 transition-all duration-500">{steps[step]}</p>
        <div className="flex gap-1.5">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                i === step ? "w-8 bg-indigo-400" : i < step ? "w-3 bg-indigo-500/40" : "w-3 bg-slate-700"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="relative mt-6 grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <motion.div
            key={item}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: item * 0.08 }}
            className="rounded-2xl border border-indigo-500/12 bg-black/20 p-4 text-left"
          >
            <div className="skeleton-line h-4 w-2/3 rounded-full" />
            <div className="skeleton-line mt-3 h-3 w-full rounded-full" />
            <div className="skeleton-line mt-2 h-3 w-4/5 rounded-full" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
