import { DISCLAIMER } from "@/lib/utils";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-gray-400 py-6 mt-auto" role="contentinfo">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-center md:text-left">{DISCLAIMER}</p>
          <p className="text-xs">
            Storm Estimator v0.1.0 · Target unit: knots
          </p>
        </div>
      </div>
    </footer>
  );
}

