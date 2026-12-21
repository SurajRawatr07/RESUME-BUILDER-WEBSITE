import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useResumeStore } from '@/stores/resumeStore';
import { TemplateType } from '@/types/resume';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/context/ThemeContext';
import { Check, Eye, Filter } from 'lucide-react';
import {
  TEMPLATES,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
  TemplateDefinition,
} from '../templates/registry';
import { TemplateMiniPreview } from './TemplateMiniPreview';
import { TemplatePreviewModal } from './TemplatePreviewModal';
import GlowingShadow from '@/components/ui/GlowingShadow';

interface TemplateGalleryProps {
  onSelectTemplate: (templateId: TemplateType) => void;
}

export default function TemplateGallery({ onSelectTemplate }: TemplateGalleryProps) {
  const { setSelectedTemplate, selectedTemplate, resumeData } = useResumeStore();
  const { isDark } = useTheme();

  const [activeCategory, setActiveCategory] = useState<TemplateCategory>('All');
  const [previewingTemplate, setPreviewingTemplate] = useState<TemplateDefinition | null>(null);

  const filteredTemplates =
    activeCategory === 'All'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === activeCategory);

  const handleSelect = (templateId: TemplateType) => {
    setSelectedTemplate(templateId);
    onSelectTemplate(templateId);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Category Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b pb-4 border-gray-200 dark:border-gray-800">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-300 shrink-0">
            <Filter className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Category</span>
          </div>
          {TEMPLATE_CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs font-semibold'
                    : isDark
                    ? 'text-gray-400 hover:text-white hover:bg-gray-800'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-gray-500 dark:text-gray-400 shrink-0">
          Showing {filteredTemplates.length} of {TEMPLATES.length} Templates
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredTemplates.map((template, i) => {
            const isSelected = selectedTemplate === template.id;

            return (
              <motion.div
                layout
                key={template.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.03, duration: 0.25, ease: 'easeOut' }}
                className="h-full"
              >
                <GlowingShadow
                  variant="primary"
                  active={isSelected}
                  rounded="rounded-xl"
                  className="h-full"
                >
                  <div
                    data-template-id={template.id}
                    className={`group h-full rounded-xl overflow-hidden border transition-all duration-300 flex flex-col ${
                      isSelected
                        ? 'border-indigo-600 shadow-md ring-2 ring-indigo-500/20'
                        : isDark
                        ? 'border-white/[0.09] hover:border-indigo-500/40 bg-[#171717] shadow-xs'
                        : 'border-black/[0.08] hover:border-indigo-500/30 bg-white shadow-xs hover:shadow-sm'
                    }`}
                  >
                {/* Visual Mini Preview Container */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Preview ${template.name} template`}
                  className="relative p-4 bg-gray-50/70 dark:bg-[#111111] flex justify-center items-center cursor-pointer overflow-hidden border-b border-black/[0.08] dark:border-white/[0.09]"
                  onClick={() => setPreviewingTemplate(template)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewingTemplate(template);
                    }
                  }}
                >
                  {/* Miniature Overleaf LaTeX preview */}
                  <div className="w-full max-w-[220px] shadow-xs group-hover:shadow-md transition-shadow duration-200 pointer-events-none">
                    <TemplateMiniPreview template={template} />
                  </div>

                  {/* Hover Overlay with Quick Preview */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-2 backdrop-blur-[1px]">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewingTemplate(template);
                      }}
                      className="px-3 py-1.5 bg-white text-gray-900 text-xs font-semibold rounded-lg shadow-md hover:bg-gray-100 flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Preview</span>
                    </button>
                  </div>

                  {/* Selected Indicator Ribbon */}
                  {isSelected && (
                    <div className="absolute top-3 right-3 w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center shadow-xs z-10 pointer-events-none">
                      <Check className="w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                </div>

                {/* Simple Template Card (Requirement 7: Name, Role, Actions) */}
                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div
                    className="cursor-pointer"
                    onClick={() => setPreviewingTemplate(template)}
                  >
                    <h3
                      className={`font-bold text-base leading-tight ${
                        isDark ? 'text-white' : 'text-gray-900'
                      }`}
                    >
                      {template.name}
                    </h3>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-1">
                      {template.role}
                    </p>
                  </div>

                  {/* Action Buttons: Preview and Use This Template */}
                  <div className="grid grid-cols-2 gap-2 pt-1 relative z-10">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewingTemplate(template);
                      }}
                      className={`text-xs h-9 rounded-lg font-medium cursor-pointer ${
                        isDark
                          ? 'border-gray-800 hover:bg-gray-800 text-gray-300'
                          : 'border-gray-300 hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 mr-1 text-gray-500" />
                      Preview
                    </Button>

                    <GlowingShadow variant="button" rounded="rounded-lg">
                      <Button
                        type="button"
                        size="sm"
                        data-use-template={template.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelect(template.id);
                        }}
                        className={`w-full text-xs h-9 rounded-lg font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                            : 'bg-gray-900 hover:bg-indigo-600 text-white dark:bg-indigo-600 dark:hover:bg-indigo-700'
                        }`}
                      >
                        Use This Template
                      </Button>
                    </GlowingShadow>
                  </div>
                </div>
              </div>
            </GlowingShadow>
          </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Full Screen A4 Preview Modal */}
      <TemplatePreviewModal
        template={previewingTemplate}
        isOpen={!!previewingTemplate}
        onClose={() => setPreviewingTemplate(null)}
        onSelect={(templateId) => {
          const typedId = templateId as TemplateType;
          setSelectedTemplate(typedId);
          setPreviewingTemplate(null);
          onSelectTemplate(typedId);
        }}
        resumeData={resumeData}
      />
    </div>
  );
}
