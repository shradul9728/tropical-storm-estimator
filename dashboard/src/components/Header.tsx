"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navItems = [
  { label: "Storm Analyzer", path: "/", icon: "satellite_alt" },
  { label: "Storm Explorer", path: "/explorer", icon: "explore" },
  { label: "Model Metrics", path: "/evaluation", icon: "analytics" },
  { label: "API Console", path: "/api-console", icon: "terminal" },
];

export default function Header() {
  const pathname = usePathname();
  const [utcTime, setUtcTime] = useState("--:--:--Z");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setUtcTime(
        now.getUTCHours().toString().padStart(2, "0") +
          ":" +
          now.getUTCMinutes().toString().padStart(2, "0") +
          ":" +
          now.getUTCSeconds().toString().padStart(2, "0") +
          "Z"
      );
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="fixed top-0 left-0 w-full z-50 border-b border-outline-variant/30"
      style={{ background: "linear-gradient(180deg, #090e1c 0%, #0e1321 100%)", backdropFilter: "blur(16px)" }}>
      {/* Warning Banner */}
      <div className="h-8 w-full bg-error-container/10 px-6 flex items-center justify-between">
        <div className="flex items-center gap-2 text-tertiary">
          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>warning</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] font-semibold">
            Research Preview — Not an official forecast system
          </span>
        </div>
        <div className="flex items-center gap-4 font-mono text-[11px] text-on-surface-variant">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            ResNet-18 v2.4
          </span>
        </div>
      </div>

      {/* Main Nav */}
      <div className="h-14 px-6 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-primary"
              style={{ background: "linear-gradient(135deg, rgba(76,215,246,0.15), rgba(76,215,246,0.05))", boxShadow: "0 0 20px rgba(6,182,212,0.15)" }}>
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>cyclone</span>
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-primary font-bold text-[17px] tracking-tight font-[Inter]">CYCLONE.AI</span>
                <span className="text-outline font-mono text-[10px]">//</span>
                <span className="text-on-surface font-medium text-[13px] tracking-tight font-[Inter]">Storm Intensity Estimator</span>
              </div>
            </div>
          </Link>

          {/* Navigation */}
          <nav className="hidden lg:flex items-center gap-1 ml-4">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-primary/15 text-primary shadow-[0_0_12px_rgba(76,215,246,0.1)]"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                  }`}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container font-mono text-[11px]">
            <span className="material-symbols-outlined text-secondary" style={{ fontSize: 14 }}>schedule</span>
            <span className="text-on-surface-variant">UTC</span>
            <span className="text-on-surface font-semibold">{utcTime}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
