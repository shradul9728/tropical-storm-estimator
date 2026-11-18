"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navItems = [
  { label: "Analyzer", path: "/", icon: "satellite_alt" },
  { label: "Model Metrics", path: "/evaluation", icon: "analytics" },
  { label: "API Health", path: "/api-console", icon: "terminal" },
];

export default function Header() {
  const pathname = usePathname();
  const [utcTime, setUtcTime] = useState("--:--:--Z");
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");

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

  useEffect(() => {
    fetch("/health")
      .then((r) => r.json())
      .then((d) => setApiStatus(d.status === "ok" ? "online" : "offline"))
      .catch(() => setApiStatus("offline"));
    const interval = setInterval(() => {
      fetch("/health")
        .then((r) => r.json())
        .then((d) => setApiStatus(d.status === "ok" ? "online" : "offline"))
        .catch(() => setApiStatus("offline"));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header
      className="fixed top-0 left-0 w-full z-50 border-b border-outline-variant/20"
      style={{
        background: "rgba(14, 19, 33, 0.85)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
      }}
    >
      {/* Research Banner */}
      <div className="h-7 w-full px-6 flex items-center justify-between" style={{ background: "rgba(255,185,95,0.06)" }}>
        <div className="flex items-center gap-2 text-tertiary">
          <span className="material-symbols-outlined" style={{ fontSize: 13 }}>science</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] font-medium">
            Research Preview — Not an official forecast system
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-3 font-mono text-[10px]">
          <span className="flex items-center gap-1.5 text-on-surface-variant">
            <span className={`w-1.5 h-1.5 rounded-full ${
              apiStatus === "online" ? "bg-green-400" : apiStatus === "offline" ? "bg-error" : "bg-tertiary animate-pulse"
            }`} />
            {apiStatus === "online" ? "GPU Online" : apiStatus === "offline" ? "Offline" : "Checking..."}
          </span>
        </div>
      </div>

      {/* Main Nav */}
      <div className="h-14 px-6 flex items-center justify-between">
        {/* Logo + Nav */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-3 group">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-primary transition-transform group-hover:scale-105"
              style={{
                background: "linear-gradient(135deg, rgba(76,215,246,0.15), rgba(76,215,246,0.05))",
                boxShadow: "0 0 24px rgba(6,182,212,0.12)",
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>cyclone</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-primary font-bold text-[17px] tracking-tight font-[Inter]">CYCLONE</span>
              <span className="text-primary/50 font-bold text-[17px] tracking-tight font-[Inter]">.AI</span>
            </div>
          </Link>

          {/* Nav pills */}
          <nav className="hidden md:flex items-center gap-1 ml-2">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-all duration-200 font-[Inter] ${
                    isActive
                      ? "bg-primary/12 text-primary"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-white/[0.04]"
                  }`}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: 16, fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
                  >
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.03] font-mono text-[11px]">
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 14 }}>schedule</span>
            <span className="text-on-surface-variant">UTC</span>
            <span className="text-on-surface font-semibold tabular-nums">{utcTime}</span>
          </div>
          {/* Mobile menu */}
          <div className="md:hidden flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`p-2 rounded-lg transition-colors ${
                    isActive ? "text-primary bg-primary/10" : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{item.icon}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
