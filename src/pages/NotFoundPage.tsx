import { useNavigate } from "react-router-dom";
import { Home, FileText } from "lucide-react";
import BrandWordmark from "@/components/ui/BrandWordmark";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center px-4 py-12 bg-transparent text-slate-900 dark:text-white">
      <div className="max-w-md w-full rounded-2xl border border-black/[0.08] dark:border-white/[0.09] bg-white dark:bg-[#171717] p-8 text-center shadow-sm space-y-5">
        <div className="flex justify-center">
          <BrandWordmark
            size="lg"
            onClick={() => navigate("/")}
            ariaLabel="Resume Craft Home"
          />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Error 404
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Page Not Found
          </h1>
          <p className="text-sm text-slate-600 dark:text-neutral-400 leading-relaxed">
            The page you are looking for does not exist or may have been moved.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate("/", { replace: true })}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
          <button
            type="button"
            onClick={() => {
              navigate("/", { replace: true });
              setTimeout(() => {
                document
                  .getElementById("templates")
                  ?.scrollIntoView({ behavior: "smooth" });
              }, 150);
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl border border-slate-300 dark:border-neutral-700 text-sm font-semibold text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Explore Templates</span>
          </button>
        </div>
      </div>
    </main>
  );
}
