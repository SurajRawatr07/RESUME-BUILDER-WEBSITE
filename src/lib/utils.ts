import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ResumeData, TemplateType } from "@/types/resume";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  if (!dateString) return "";

  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "";

  return date.toLocaleString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export function getInitials(name?: string): string {
  if (!name || !name.trim()) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const exportToPDF = async (
  resumeOrId: ResumeData | string,
  fileName: string,
  templateId?: TemplateType
): Promise<void> => {
  const { exportToPDF: runExport } = await import("./resumeExport");
  return runExport(resumeOrId, fileName, templateId);
};

export const exportToDOCX = async (data: unknown, fileName: string): Promise<void> => {
  const { exportToDOCX: runExport } = await import("./resumeExport");
  return runExport(data, fileName);
};