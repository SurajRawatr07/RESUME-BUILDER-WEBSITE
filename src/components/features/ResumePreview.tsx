import React, { useDeferredValue } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useResumeStore } from '@/stores/resumeStore';
import { getTemplateById } from '../templates/registry';

const ResumePreview = React.memo(function ResumePreview() {
  const selectedTemplate = useResumeStore((state) => state.selectedTemplate);
  const resumeData = useResumeStore((state) => state.resumeData);
  const deferredData = useDeferredValue(resumeData);
  const templateDef = getTemplateById(selectedTemplate);
  const TemplateComponent = templateDef.component;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={templateDef.id}
        id="resume-preview-content"
        initial={{ opacity: 0, scale: 0.98, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: -8 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className="resume-preview bg-white shadow-xl rounded-sm overflow-hidden border border-gray-200 print:border-none print:shadow-none print:rounded-none"
      >
        <TemplateComponent data={deferredData} />
      </motion.div>
    </AnimatePresence>
  );
});

export default ResumePreview;
