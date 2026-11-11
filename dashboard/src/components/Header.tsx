"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navItems = [
  { label: "Live Inference & Inspector", path: "/" },
  { label: "Temporal Storm Explorer", path: "/explorer" },
  { label: "Model Evaluation & Metrics", path: "/evaluation" },
  { label: "API Console & System Health", path: "/api-console" },
];

export default function Header() {
  const pathname = usePathname();
  const [utcTime, setUtcTime] = useState("00:00:00Z");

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
    <header className="fixed top-0 left-0 w-full z-50 bg-surface-container-lowest/95 backdrop-blur-md shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
      <div className="h-28 w-full flex flex-col">
        {/* Warning Banner */}
        <div className="h-7 w-full bg-surface-container-low px-gutter flex items-center justify-between font-mono text-label-meta">
          <div className="flex items-center gap-space-sm text-tertiary">
            <span className="material-symbols-outlined text-sm leading-none">
              warning
            </span>
            <span className="uppercase tracking-wider">
              Research Preview — Not an official forecast system. Do not use for
              emergency decisions.
            </span>
          </div>
          <div className="flex items-center gap-space-lg text-on-surface-variant font-mono text-label-code">
            <span className="flex items-center gap-space-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
              FastAPI v0.109 Core
            </span>
            <span>MODEL ID: RESNET18-IR-V2.4</span>
          </div>
        </div>

        {/* Main Nav Bar */}
        <div className="flex-1 w-full px-gutter flex items-center justify-between">
          <div className="flex items-center gap-space-xl">
            {/* Logo */}
            <div className="flex items-center gap-space-md">
              <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary shadow-[0_0_12px_rgba(6,182,212,0.25)]">
                <span className="material-symbols-outlined text-2xl">
                  cyclone
                </span>
              </div>
              <div>
                <div className="flex items-center gap-space-xs text-headline-sm">
                  <span className="text-primary font-bold font-inter">
                    CYCLONE.AI
                  </span>
                  <span className="text-on-surface-variant font-mono text-label-code">
                    //
                  </span>
                  <span className="tracking-tight font-medium text-on-surface font-inter">
                    Storm Intensity Estimator
                  </span>
                </div>
                <div className="font-mono text-label-meta text-on-surface-variant flex items-center gap-space-xs mt-0.5">
                  <span className="text-primary">NOAA/GOES-16</span>
                  <span>•</span>
                  <span>ECMWF REANALYSIS ENSEMBLE</span>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex items-center gap-space-xs p-space-xs bg-surface-container-low rounded-lg">
              {navItems.map((item) => {
                const isActive = pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`px-space-md py-space-xs font-inter text-body-sm transition-colors ${
                      isActive
                        ? "bg-primary-container text-on-primary-container font-semibold rounded-lg"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-space-md">
            {/* API Status */}
            <div className="hidden xl:flex items-center gap-space-sm px-space-md py-space-xs bg-surface-container rounded-lg font-mono text-label-code">
              <span className="w-2 h-2 rounded-full bg-primary"></span>
              <span className="text-on-surface-variant">API:</span>
              <span className="text-primary font-semibold">Online</span>
              <span className="text-outline-variant">•</span>
              <span className="text-on-surface-variant">
                PyTorch ResNet-18
              </span>
              <span className="text-outline-variant">•</span>
              <span className="text-secondary font-mono text-telemetry-md">
                14ms
              </span>
            </div>

            {/* Model Selector */}
            <div className="flex items-center gap-space-xs px-space-md py-space-xs bg-surface-container-low rounded-lg font-mono text-label-code text-on-surface-variant">
              <span className="material-symbols-outlined text-sm text-primary">
                layers
              </span>
              <select className="bg-transparent text-on-surface font-mono text-label-code focus:outline-none cursor-pointer pr-space-xs">
                <option
                  className="bg-surface-container text-on-surface"
                  value="resnet18"
                >
                  ResNet-18 (Production)
                </option>
                <option
                  className="bg-surface-container text-on-surface"
                  value="vit-b16"
                >
                  ViT-B/16 (Experimental)
                </option>
                <option
                  className="bg-surface-container text-on-surface"
                  value="convnext-s"
                >
                  ConvNeXt-S (Dense IR)
                </option>
              </select>
            </div>

            {/* UTC Clock */}
            <div className="flex items-center gap-space-xs px-space-md py-space-xs bg-surface-container rounded-lg font-mono text-label-code">
              <span className="material-symbols-outlined text-sm text-secondary">
                schedule
              </span>
              <span className="text-on-surface-variant">UTC:</span>
              <span className="text-on-surface font-mono text-telemetry-md">
                {utcTime}
              </span>
            </div>

            {/* Profile */}
            <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-lg">person</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

