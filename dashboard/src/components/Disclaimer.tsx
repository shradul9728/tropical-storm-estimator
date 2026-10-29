import { DISCLAIMER } from "@/lib/utils";

export default function Disclaimer() {
  return (
    <div
      className="bg-amber-50 border-l-4 border-amber-400 text-amber-800 px-4 py-3 rounded-r text-sm"
      role="alert"
    >
      <p className="font-medium">⚠️ Non-Operational Research Tool</p>
      <p className="mt-1 text-xs">{DISCLAIMER}</p>
    </div>
  );
}

