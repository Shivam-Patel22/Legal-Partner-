'use client';

import { motion, useReducedMotion } from 'motion/react';
import { Compass, UsersRound, CalendarCheck, FolderKanban } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/ShadcnCard';

const JOURNEY_STEPS = [
  {
    number: '01',
    title: 'Explore legal services',
    description:
      'Browse structured legal categories and discover transparent service listings tailored to business needs.',
    icon: Compass,
  },
  {
    number: '02',
    title: 'Compare professionals',
    description:
      'Review verified provider profiles, practice areas, scope of work, deliverables, and pricing models.',
    icon: UsersRound,
  },
  {
    number: '03',
    title: 'Connect and book',
    description:
      'Book fixed-price offerings directly or submit your requirements to request a custom quotation.',
    icon: CalendarCheck,
  },
  {
    number: '04',
    title: 'Manage your legal work',
    description:
      'Track booking milestones, exchange documents securely, message providers, and manage invoices in one workspace.',
    icon: FolderKanban,
  },
];

export function HowItWorksTimeline() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="how-it-works"
      className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-20 lg:py-24 space-y-12"
    >
      <div className="space-y-3 max-w-2xl">
        <h2 className="text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.1] tracking-[-0.02em] text-[#151515]">
          From discovery to delivery in four clear steps.
        </h2>
      </div>

      {/* Desktop Connected Horizontal Timeline (lg+) */}
      <div className="hidden lg:block relative">
        {/* Understated horizontal connecting rail behind step indicators */}
        <div
          aria-hidden="true"
          className="absolute top-[22px] left-[calc(12.5%-12px)] right-[calc(12.5%-12px)] h-px bg-[#DCD8D1]"
        >
          <div className="w-full h-full flex items-center justify-between px-[16.66%]">
            <span className="w-2 h-2 rounded-full bg-[#4F9692]/50 ring-4 ring-[#F4EFE7]" />
            <span className="w-2 h-2 rounded-full bg-[#4F9692]/50 ring-4 ring-[#F4EFE7]" />
            <span className="w-2 h-2 rounded-full bg-[#4F9692]/50 ring-4 ring-[#F4EFE7]" />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6 items-stretch">
          {JOURNEY_STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="flex flex-col gap-5 h-full"
              >
                {/* Step Indicator Node */}
                <div className="relative z-10 flex items-center justify-center">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#4F9692]/35 bg-[#FFFFFF] px-4 py-2 shadow-[0_1px_2px_rgba(21,21,21,0.04)]">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4F9692]">
                      Step
                    </span>
                    <span className="text-[16px] font-bold tracking-tight text-[#4F9692] tabular-nums">
                      {step.number}
                    </span>
                  </div>
                </div>

                {/* Card */}
                <Card className="group flex-1 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4F9692]/60 hover:shadow-[0_6px_18px_rgba(21,21,21,0.05)] motion-reduce:transition-none motion-reduce:transform-none">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#4F9692]">
                        Step {step.number}
                      </span>
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#DCD8D1]/80 bg-[#F4EFE7]/60 text-[#4F9692] transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none">
                        <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                    </div>
                    <CardTitle>{step.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <CardDescription>{step.description}</CardDescription>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Tablet 2-Column Stepper Layout (md to lg) */}
      <div className="hidden md:grid lg:hidden grid-cols-2 gap-6 items-stretch">
        {JOURNEY_STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div
              key={step.number}
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="h-full"
            >
              <Card className="group h-full flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4F9692]/60 motion-reduce:transition-none motion-reduce:transform-none">
                <CardHeader>
                  <div className="flex items-center justify-between gap-3 pb-2 mb-1 border-b border-[#DCD8D1]/60">
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-bold tracking-[0.08em] text-[#4F9692] tabular-nums">
                      STEP {step.number}
                    </span>
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#DCD8D1]/80 bg-[#F4EFE7]/60 text-[#4F9692] transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none">
                      <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </div>
                  <CardTitle>{step.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex-1">
                  <CardDescription>{step.description}</CardDescription>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Mobile Vertical Timeline (< md) */}
      <div className="md:hidden relative pl-10 space-y-5">
        <div
          aria-hidden="true"
          className="absolute left-[15px] top-4 bottom-4 w-px bg-[#DCD8D1]"
        />
        {JOURNEY_STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div
              key={step.number}
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
              className="relative"
            >
              {/* Left Vertical Timeline Node */}
              <span
                aria-hidden="true"
                className="absolute -left-10 top-5 w-8 h-8 rounded-full border border-[#4F9692]/40 bg-[#FFFFFF] text-[12px] font-bold text-[#4F9692] flex items-center justify-center tabular-nums shadow-[0_1px_2px_rgba(21,21,21,0.04)]"
              >
                {step.number}
              </span>

              <Card className="group">
                <CardHeader className="p-5 pb-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4F9692]">
                      Step {step.number}
                    </span>
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#DCD8D1]/80 bg-[#F4EFE7]/60 text-[#4F9692]">
                      <Icon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </div>
                  <CardTitle className="text-[17px]">{step.title}</CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                  <CardDescription>{step.description}</CardDescription>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
