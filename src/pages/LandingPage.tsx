import React, { useState } from 'react';

import {
  AnimatedChooseTemplateIcon,
  AnimatedAddInfoIcon,
  AnimatedCustomizeResumeIcon,
  AnimatedExportIcon,
} from '@/components/icons/animated';

import { useTheme } from '@/context/ThemeContext';
import HeroOne from '@/components/ui/hero-01';
import TemplateGallery from '@/components/features/TemplateGallery';
import StackedCircularFooter from '@/components/ui/StackedCircularFooter';
import GlowingShadow from '@/components/ui/GlowingShadow';
import {
  DisclosureGroup,
  Disclosure,
  DisclosureTrigger,
  DisclosureIndicator,
  DisclosurePanel,
} from '@/components/ui/DisclosureGroup';
import { TemplateType } from '@/types/resume';
import { getTemplateById } from '@/components/templates/registry';

interface LandingPageProps {
  onStartBuilding: (templateId?: TemplateType) => void;
  onNavigateToDashboard?: () => void;
  onNavigateToProfile?: () => void;
  onNavigateToLogin?: () => void;
  onNavigateToSignup?: () => void;
  pendingTemplateId?: TemplateType | null;
  onDismissPendingTemplate?: () => void;
}

const steps = [
  {
    step: '01',
    icon: AnimatedChooseTemplateIcon,
    title: 'Choose a Template',
    desc: 'Select a professional resume format designed for your career path.',
  },
  {
    step: '02',
    icon: AnimatedAddInfoIcon,
    title: 'Add Your Information',
    desc: 'Enter your education, experience, skills, projects and other relevant information.',
  },
  {
    step: '03',
    icon: AnimatedCustomizeResumeIcon,
    title: 'Customize Your Resume',
    desc: 'Edit sections and adjust your content while keeping the professional document structure.',
  },
  {
    step: '04',
    icon: AnimatedExportIcon,
    title: 'Export',
    desc: 'Generate your final resume as a clean, print-ready PDF.',
  },
];

const faqs = [
  {
    id: 'faq-1',
    question: 'What is Resume Craft?',
    answer:
      'Resume Craft is a modern resume builder that helps you create professional, ATS-friendly resumes using structured templates, live previews, and resume optimization tools.',
  },
  {
    id: 'faq-2',
    question: 'Are the resume templates ATS-friendly?',
    answer:
      'Yes. Resume Craft templates are designed with clean structure, readable typography, consistent sections, and ATS-friendly formatting to make resume content easier for applicant tracking systems to parse.',
  },
  {
    id: 'faq-3',
    question: 'Can I check my resume ATS score?',
    answer:
      'Yes. The ATS checker analyzes your resume against relevant criteria such as keywords, skills, experience, projects, structure, and ATS formatting to provide a role-aware score.',
  },
  {
    id: 'faq-4',
    question: 'Can I create a resume for different job roles?',
    answer:
      'Yes. Resume Craft provides templates and role-focused resume options for areas such as Software Engineering, Full Stack Development, Frontend Development, CS/IT, internships, fresher roles, and other professional positions.',
  },
];

const renderBrandCopy = (text: string): React.ReactNode => {
  if (!text.includes('Resume Craft')) return text;
  const parts = text.split('Resume Craft');
  return (
    <>
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {part}
          {index < parts.length - 1 && (
            <span className="brand-script-text text-[1.15em] font-normal text-neutral-900 dark:text-neutral-100">
              Resume Craft
            </span>
          )}
        </React.Fragment>
      ))}
    </>
  );
};

interface StepCardProps {
  step: (typeof steps)[number];
  isDark: boolean;
}

const StepCard: React.FC<StepCardProps> = ({ step, isDark }) => {
  const [isHovered, setIsHovered] = useState(false);
  const Icon = step.icon;

  return (
    <GlowingShadow variant="subtle" rounded="rounded-2xl" className="h-full">
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`h-full p-6 rounded-2xl border transition-all ${
          isDark
            ? 'bg-[#171717] border-white/[0.09] hover:border-white/[0.16]'
            : 'bg-white border-black/[0.08] shadow-xs hover:shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 text-[#111111] dark:text-neutral-100 flex items-center justify-center transition-colors">
            <Icon
              isHovered={isHovered}
              className="w-7 h-7 sm:w-7 sm:h-7 md:w-[30px] md:h-[30px] lg:w-8 lg:h-8 text-[#111111] dark:text-neutral-100"
            />
          </div>
          <span className="text-2xl font-black text-gray-300 dark:text-gray-700 select-none">
            {step.step}
          </span>
        </div>
        <h3 className="text-base font-bold mb-2 text-gray-900 dark:text-white">
          {step.title}
        </h3>
        <p
          className={`text-xs sm:text-sm leading-relaxed ${
            isDark ? 'text-gray-400' : 'text-gray-600'
          }`}
        >
          {step.desc}
        </p>
      </div>
    </GlowingShadow>
  );
};

export default function LandingPage({
  onStartBuilding,
  onNavigateToDashboard,
  onNavigateToProfile,
  onNavigateToLogin,
  onNavigateToSignup,
  pendingTemplateId,
  onDismissPendingTemplate,
}: LandingPageProps) {
  const { isDark } = useTheme();
  const pendingTemplateDef = pendingTemplateId ? getTemplateById(pendingTemplateId) : null;

  const scrollTo = (id: string) => {
    document.getElementById(id.replace('#', ''))?.scrollIntoView({
      behavior: 'smooth',
    });
  };

  return (
    <div
      className={`min-h-screen overflow-x-hidden transition-colors duration-200 bg-transparent ${
        isDark ? 'text-[#F3F3EE]' : 'text-gray-900'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-indigo-600 focus:text-white focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* ========================================
          1. HERO-01 TEMPLATE (Header + Hero + BrandSlider)
      ======================================== */}
      <HeroOne
        onStartBuilding={onStartBuilding}
        onNavigateToLogin={onNavigateToLogin}
        onNavigateToSignup={onNavigateToSignup}
        onNavigateToDashboard={onNavigateToDashboard}
        onNavigateToProfile={onNavigateToProfile}
        onScrollTo={scrollTo}
      />

      <main id="main-content">
      {/* ========================================
          2. HOW IT WORKS
      ======================================== */}
      <section
        id="how-it-works"
        className="py-20 sm:py-24 border-b border-black/[0.06] dark:border-white/[0.08] bg-transparent"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Simple 4-Step Process
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2 mb-4">
              How It Works
            </h2>
            <p className={`text-sm sm:text-base ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Create a recruiter-ready, ATS-compliant resume in minutes without design friction.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step) => (
              <StepCard key={step.step} step={step} isDark={isDark} />
            ))}
          </div>
        </div>
      </section>

      {/* ========================================
          3. TEMPLATES
      ======================================== */}
      <section
        id="templates"
        className="py-20 sm:py-24 border-b border-black/[0.06] dark:border-white/[0.08] bg-transparent"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Role-Specific Designs
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2">
              9 Professional Resume Templates
            </h2>
          </div>

          {pendingTemplateDef && (
            <div
              id="preserved-template-banner"
              className="mb-8 max-w-2xl mx-auto p-4 rounded-xl border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/70 dark:bg-indigo-950/30 flex flex-col sm:flex-row items-center justify-between gap-3"
            >
              <div className="text-center sm:text-left">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Ready to continue with {pendingTemplateDef.name}
                </p>
                <p className="text-xs text-slate-600 dark:text-neutral-300 mt-0.5">
                  Your selected template was preserved. Open it in the editor or choose another template below.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  id="continue-preserved-template-btn"
                  onClick={() => onStartBuilding(pendingTemplateDef.id)}
                  className="px-4 py-2 min-h-[38px] rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Open in Editor
                </button>
                {onDismissPendingTemplate && (
                  <button
                    type="button"
                    onClick={onDismissPendingTemplate}
                    className="px-3 py-2 min-h-[38px] rounded-lg border border-slate-300 dark:border-neutral-700 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            </div>
          )}

          <TemplateGallery onSelectTemplate={(templateId) => onStartBuilding(templateId)} />
        </div>
      </section>

      {/* ========================================
          4. FAQ
      ======================================== */}
      <section id="faq" className="py-20 sm:py-24 bg-transparent">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Frequently Asked Questions
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2 mb-4">
              FAQ
            </h2>
            <p className={`text-sm sm:text-base ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              {renderBrandCopy(
                'Clear answers to common questions about Resume Craft and our ATS templates.'
              )}
            </p>
          </div>

          <DisclosureGroup defaultExpandedKeys={['faq-1']} allowsMultipleExpanded={false}>
            {faqs.map((faq) => (
              <Disclosure key={faq.id} id={faq.id}>
                <DisclosureTrigger>
                  <span className="font-bold text-base sm:text-lg text-gray-900 dark:text-gray-100 pr-4 leading-snug">
                    {renderBrandCopy(faq.question)}
                  </span>
                  <DisclosureIndicator />
                </DisclosureTrigger>
                <DisclosurePanel>
                  <p className="text-sm sm:text-base leading-relaxed text-gray-600 dark:text-gray-300">
                    {renderBrandCopy(faq.answer)}
                  </p>
                </DisclosurePanel>
              </Disclosure>
            ))}
          </DisclosureGroup>
        </div>
      </section>
      </main>

      {/* ========================================
          6. FOOTER
      ======================================== */}
      <StackedCircularFooter
        isDark={isDark}
        scrollTo={scrollTo}
        onStartBuilding={() => onStartBuilding()}
      />
    </div>
  );
}
