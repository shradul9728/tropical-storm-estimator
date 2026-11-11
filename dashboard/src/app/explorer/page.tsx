"use client";

import { useState, useEffect, useMemo } from "react";

// Storm metadata presets
interface StormData {
  id: string;
  name: string;
  code: string;
  basin: string;
  category: string;
  categoryLevel: number;
  dateRange: string;
  description: string;
  duration: string;
  durationSub: string;
  peakIntensity: string;
  peakPressure: string;
  mae: string;
  maeCi: string;
  recurrentGain: string;
  recurrentCompare: string;
  totalFrames: number;
  archivedText: string;
}

const STORMS: Record<string, StormData> = {
  ida: {
    id: "ida",
    name: "Storm IDA (2021) — 64 frames [Cat 4]",
    code: "AL092021",
    basin: "NATL (North Atlantic)",
    category: "CATEGORY 4",
    categoryLevel: 4,
    dateRange: "2021-08-26 12:00Z → 2021-09-01 18:00Z",
    description:
      "Devastating Category 4 Atlantic hurricane that made landfall near Port Fourchon, Louisiana, on August 29, 2021. Underwent extreme rapid intensification over exceptionally warm Gulf waters with SSTs exceeding 30°C.",
    duration: "144 hrs",
    durationSub: "64 synoptic cycles",
    peakIntensity: "130 kts",
    peakPressure: "929 hPa Central",
    mae: "4.1 kts",
    maeCi: "± 0.6 kts CI (95%)",
    recurrentGain: "+18%",
    recurrentCompare: "vs Single-frame CNN",
    totalFrames: 64,
    archivedText: "Archived Sensor Frames: 64 / 64 Synced",
  },
  dorian: {
    id: "dorian",
    name: "Storm DORIAN (2019) — 82 frames [Cat 5]",
    code: "AL052019",
    basin: "NATL (North Atlantic)",
    category: "CATEGORY 5",
    categoryLevel: 5,
    dateRange: "2019-08-24 06:00Z → 2019-09-07 18:00Z",
    description:
      "Extremely catastrophic Category 5 Atlantic hurricane that stalled over Grand Bahama Island with 160 kt peak sustained winds before recurving along the United States Eastern Seaboard.",
    duration: "192 hrs",
    durationSub: "82 synoptic cycles",
    peakIntensity: "160 kts",
    peakPressure: "910 hPa Central",
    mae: "4.4 kts",
    maeCi: "± 0.7 kts CI (95%)",
    recurrentGain: "+21%",
    recurrentCompare: "vs Single-frame CNN",
    totalFrames: 82,
    archivedText: "Archived Sensor Frames: 82 / 82 Synced",
  },
  michael: {
    id: "michael",
    name: "Storm MICHAEL (2018) — 56 frames [Cat 5]",
    code: "AL142018",
    basin: "NATL (North Atlantic)",
    category: "CATEGORY 5",
    categoryLevel: 5,
    dateRange: "2018-10-07 06:00Z → 2018-10-12 18:00Z",
    description:
      "First Category 5 hurricane on record to make landfall in the Florida Panhandle near Mexico Beach, maintaining continuous rapid intensification right up to coastal impact.",
    duration: "126 hrs",
    durationSub: "56 synoptic cycles",
    peakIntensity: "140 kts",
    peakPressure: "919 hPa Central",
    mae: "3.9 kts",
    maeCi: "± 0.5 kts CI (95%)",
    recurrentGain: "+19%",
    recurrentCompare: "vs Single-frame CNN",
    totalFrames: 56,
    archivedText: "Archived Sensor Frames: 56 / 56 Synced",
  },
  ian: {
    id: "ian",
    name: "Storm IAN (2022) — 72 frames [Cat 5]",
    code: "AL092022",
    basin: "NATL (North Atlantic)",
    category: "CATEGORY 5",
    categoryLevel: 5,
    dateRange: "2022-09-23 06:00Z → 2022-10-02 12:00Z",
    description:
      "Deadly Category 5 hurricane that struck western Cuba and southwestern Florida, characterized by an expansive eyewall structure, rapid deep convection cycles, and severe storm surge.",
    duration: "168 hrs",
    durationSub: "72 synoptic cycles",
    peakIntensity: "140 kts",
    peakPressure: "936 hPa Central",
    mae: "4.3 kts",
    maeCi: "± 0.6 kts CI (95%)",
    recurrentGain: "+17%",
    recurrentCompare: "vs Single-frame CNN",
    totalFrames: 72,
    archivedText: "Archived Sensor Frames: 72 / 72 Synced",
  },
};

// Multi-frame IR filmstrip frames
const FILMSTRIP_CARDS = [
  {
    stepIndex: 1,
    frameIndex: 33,
    timeLabel: "t-15h",
    date: "08-28 21:00Z",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCOLiKbgn9gpzhXD5Qk_IXd8P1skCw_o6_uBpbaduC91hX0ab3sWmaupiT7xTTaRK-t9pnnWS1lviH62bNrcw7fTVtCf1Q509mfbvbYPrVR9A6KzY0HL0fPZHNKPejbOjwNNHGsJ_2nQX53kWPxI91lxNE3pjzbSva2Yin4MtG6T0PyW2WVWWfACvkKI_zL4xlJCie-6Co8HICqG0PQmHzqQ8nTTrtN9qFqcHsXthzW",
    eyeStatus: "Eye Ragged",
    speed: "85.2",
    delta: "+10.1 kts/3h",
    isCurrent: false,
  },
  {
    stepIndex: 2,
    frameIndex: 36,
    timeLabel: "t-12h",
    date: "08-29 00:00Z",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuACHNfjflu0dxeu0bQVHSFAtMF-gK9qvf2av3-m6gjTcgspi0YofWVfOOJTqQPFbDr47b5A1h6hl9AhYLgMHTzJN-A2EztXzHWYZFq8H_2a382tPQwc6-MbFveJL43gpIjnL7pI_of1xJo2Q59ejoVpN9LboHtXSXh49XbE95aDZ-H2GrzC2hfq-xCU5-nKg8Gtv9Msd2Bf8kHzY2jww3DF5G34TOUehVMR_VRCSF5I",
    eyeStatus: "Eye Clearing",
    speed: "95.4",
    delta: "+10.2 kts/3h",
    isCurrent: false,
  },
  {
    stepIndex: 3,
    frameIndex: 39,
    timeLabel: "t-9h",
    date: "08-29 03:00Z",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBkKY2OILz_MV2DR_DWGGQbq_cHTeV3pZij9nLHkKACi3ho_gccS0ZwMf8OGFTZsox58vtUP40NDHGqQlh5ITvWGTxhv00sNMIOhfUbBXAs43TMwtTCFTBp7TQBXIAwuiCBrF5yO_rzn80fLL1_AT1TOPv-cd29kKoTeos7J8zAjRm9yUkz-CLvAUmp1mUs6-Aq4AyP7ma-yMa-WgP6XSa0odvUo6DHVFRRON0uwA0M",
    eyeStatus: "Eye Distinct",
    speed: "105.1",
    delta: "+9.7 kts/3h",
    isCurrent: false,
  },
  {
    stepIndex: 4,
    frameIndex: 42,
    timeLabel: "t-6h",
    date: "08-29 06:00Z",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDEb5v7qcTdpmzGOk8sAjamGntVDYNgEJOsIQlMm7kKz8z8IMoQsmHuEMHf3gwf0XtPymBwS1q-V7axgZuBCkdc8CUMMjjbSwHYv0AGZBQBHtXfQI7WLzG9C8U7e_X3p9jhHNN7q6t5mBoOn3O4LiQFh3cIwdQKuAYqTaqwqa99CE3sejkOVwzGzKRMGSOhGffWWA-xgguzqf-jtp_7_IhJiCC4_vYzmbBTgkAbFfcj",
    eyeStatus: "Eye Pin-hole",
    speed: "114.8",
    delta: "+9.7 kts/3h",
    isCurrent: false,
  },
  {
    stepIndex: 5,
    frameIndex: 45,
    timeLabel: "t-3h",
    date: "08-29 09:00Z",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCJTnlGh7HKqteXyGIAjbA2SaIa0pJ8NyPGgVV7v1u4gMiEKqyK4lV3tCb8S6sOGWW40gtfUyhlSrneJRYNjB2XzrgmqpU_REOGD9IV5NH9db0UmGBLQx3qUWJeOXDIq479uMg7qb4vX7e8EwXIKYL672VT3IuXi5CKZZEjIR9Ffgmtdjv29PD9XMJFQzCdSY9Szvj--Etjq4a_9lzGzRny7E3q1V_mzcLMnUgC1OBO",
    eyeStatus: "Symmetric Ring",
    speed: "121.9",
    delta: "+7.1 kts/3h",
    isCurrent: false,
  },
  {
    stepIndex: 6,
    frameIndex: 48,
    timeLabel: "current t0",
    date: "08-29 12:00Z",
    imgUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAMzRCa_tARqfFH9by-wV8x5DtrGOn62yD4oUVbRYqxewA8s7Qn87qOi-IpfWr56ZlS35FB1Db0wG_7k97Lg1q-BLARArvzVQMSe2NkPuyEkn51UqkNh5DbjB3BRHWgkfk26KDSWXw_mxf38DeernfdoLiCgbDDcjknV3a2zwczScjLHxIswQGwTWwwG93AwbVoGXMbR22UjUNCYskPet8qBZuk2pWjJ2IJNCGfqMMj",
    eyeStatus: "Well-Formed Eye",
    speed: "124.6",
    delta: "+2.7 kts/3h",
    isCurrent: true,
  },
];

export default function ExplorerPage() {
  // Primary Interactive State
  const [selectedStormKey, setSelectedStormKey] = useState<string>("ida");
  const [selectedBasin, setSelectedBasin] = useState<string>("NATL");
  const [currentFrame, setCurrentFrame] = useState<number>(48);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<string>("2x");
  const [filmstripWindowIndex, setFilmstripWindowIndex] = useState<number>(0);

  const activeStorm = STORMS[selectedStormKey] ?? STORMS.ida;

  // Frame-dependent telemetry data
  const inspectData = useMemo(() => {
    // When at frame 48 (default), output the exact prompt specification
    if (currentFrame === 48) {
      return {
        timeLabel: "T-48H",
        timestamp: "2021-08-29 12:00Z",
        pred: 124.6,
        truth: 125.0,
        delta: -0.4,
        cursorX: 680,
        cursorY: 61,
      };
    }

    // Dynamic interpolation for scrubber interaction
    const totalFrames = 63;
    const progress = Math.min(Math.max(currentFrame / totalFrames, 0), 1);
    const cursorX = Math.round(65 + progress * (960 - 65));

    // Synthetic realistic curve matching Ida track
    let truth = 24.0;
    if (progress < 0.3) {
      truth = 24.0 + (progress / 0.3) * 26.0; // 24 -> 50 kts
    } else if (progress < 0.6) {
      truth = 50.0 + ((progress - 0.3) / 0.3) * 35.0; // 50 -> 85 kts
    } else if (progress < 0.85) {
      truth = 85.0 + ((progress - 0.6) / 0.25) * 45.0; // 85 -> 130 kts (RI phase)
    } else {
      truth = 130.0 - ((progress - 0.85) / 0.15) * 98.0; // decay post-landfall
    }

    // Residual variation
    const noise = Math.sin(currentFrame * 0.6) * 1.5;
    const pred = Math.max(20.0, Number((truth + noise - 0.4).toFixed(1)));
    const delta = Number((pred - truth).toFixed(1));

    // Invert knots to SVG Y (140 kts -> y=35, 20 kts -> y=235)
    const cursorY = Math.round(235 - ((pred - 20) / 120) * 200);

    const hourStr = String(Math.round(progress * 64)).padStart(3, "0");
    const hoursFromStart = progress * 144;
    const dateObj = new Date(Date.UTC(2021, 7, 26, 12, 0, 0) + hoursFromStart * 3600 * 1000);
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getUTCDate()).padStart(2, "0");
    const hours = String(dateObj.getUTCHours()).padStart(2, "0");

    return {
      timeLabel: `T-${hourStr}H`,
      timestamp: `2021-${month}-${day} ${hours}:00Z`,
      pred,
      truth: Number(truth.toFixed(1)),
      delta,
      cursorX,
      cursorY,
    };
  }, [currentFrame]);

  // Automated playback timer
  useEffect(() => {
    if (!isPlaying) return;

    const intervalLookup: Record<string, number> = {
      "1x": 1000,
      "2x": 500,
      "4x": 250,
      "8x": 125,
    };
    const speedMs = intervalLookup[playbackSpeed] ?? 500;

    const timer = setInterval(() => {
      setCurrentFrame((prev) => (prev >= 63 ? 0 : prev + 1));
    }, speedMs);

    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed]);

  const handleStepBack = () => {
    setCurrentFrame((prev) => (prev > 0 ? prev - 1 : 63));
  };

  const handleStepForward = () => {
    setCurrentFrame((prev) => (prev < 63 ? prev + 1 : 0));
  };

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  return (
    <div className="w-full min-h-screen bg-background text-on-surface flex flex-col">
      {/* ========================================================= */}
      {/* TOP SECTION: STORM SELECTION BAR                          */}
      {/* ========================================================= */}
      <section className="w-full bg-surface-container-lowest border-b border-outline-variant/30 shadow-[0_4px_24px_rgba(0,0,0,0.45)] px-gutter py-space-sm z-30">
        <div className="w-full flex flex-wrap items-center justify-between gap-space-md">
          {/* Left Group: Selectors */}
          <div className="flex flex-wrap items-center gap-space-md">
            {/* Storm Dropdown */}
            <div className="flex items-center gap-space-xs">
              <span className="material-symbols-outlined text-primary text-xl">
                storm
              </span>
              <div className="relative">
                <select
                  value={selectedStormKey}
                  onChange={(e) => {
                    setSelectedStormKey(e.target.value);
                    setCurrentFrame(48);
                  }}
                  className="appearance-none bg-surface-container text-on-surface border border-outline-variant/40 rounded-lg pl-space-md pr-space-xl py-space-xs font-mono text-body-sm font-semibold focus:outline-none focus:border-primary cursor-pointer hover:border-outline transition-colors"
                >
                  <option value="ida">
                    Storm IDA (2021) — 64 frames [Cat 4]
                  </option>
                  <option value="dorian">
                    Storm DORIAN (2019) — 82 frames [Cat 5]
                  </option>
                  <option value="michael">
                    Storm MICHAEL (2018) — 56 frames [Cat 5]
                  </option>
                  <option value="ian">
                    Storm IAN (2022) — 72 frames [Cat 5]
                  </option>
                </select>
                <span className="material-symbols-outlined text-on-surface-variant absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-base">
                  expand_more
                </span>
              </div>
            </div>

            {/* Basin Selector */}
            <div className="flex items-center gap-space-xs">
              <span className="material-symbols-outlined text-on-surface-variant text-lg">
                public
              </span>
              <div className="relative">
                <select
                  value={selectedBasin}
                  onChange={(e) => setSelectedBasin(e.target.value)}
                  className="appearance-none bg-surface-container text-on-surface border border-outline-variant/40 rounded-lg pl-space-md pr-space-xl py-space-xs font-mono text-body-sm focus:outline-none focus:border-primary cursor-pointer hover:border-outline transition-colors"
                >
                  <option value="NATL">NATL (North Atlantic)</option>
                  <option value="EPAC">EPAC (East Pacific)</option>
                  <option value="WPAC">WPAC (West Pacific)</option>
                  <option value="IO">IO (North Indian)</option>
                </select>
                <span className="material-symbols-outlined text-on-surface-variant absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-base">
                  expand_more
                </span>
              </div>
            </div>

            {/* Date Range Display */}
            <div className="hidden lg:flex items-center gap-space-xs px-space-md py-space-xs bg-surface-container-high/60 rounded-lg border border-outline-variant/30 text-on-surface font-mono text-body-sm">
              <span className="material-symbols-outlined text-primary text-base">
                calendar_month
              </span>
              <span className="tracking-tight">{activeStorm.dateRange}</span>
            </div>
          </div>

          {/* Right Group: Playback & Sync Controls */}
          <div className="flex flex-wrap items-center gap-space-md">
            {/* Playback Controls */}
            <div className="flex items-center bg-surface-container-low p-1 rounded-lg border border-outline-variant/30">
              <button
                type="button"
                onClick={handleStepBack}
                title="Step backward (3-hour cycle)"
                className="p-1.5 rounded-md hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
              >
                <span className="material-symbols-outlined text-lg leading-none">
                  fast_rewind
                </span>
              </button>

              <button
                type="button"
                onClick={togglePlay}
                className="px-3 py-1 mx-1 rounded-md bg-primary-container text-on-primary-container hover:bg-primary font-mono text-label-code font-bold flex items-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.35)] transition-all cursor-pointer focus:outline-none active:scale-95"
              >
                <span className="material-symbols-outlined text-base leading-none">
                  {isPlaying ? "pause" : "play_arrow"}
                </span>
                <span>{isPlaying ? "PAUSE" : "PLAY"}</span>
              </button>

              <button
                type="button"
                onClick={handleStepForward}
                title="Step forward (3-hour cycle)"
                className="p-1.5 rounded-md hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors focus:outline-none"
              >
                <span className="material-symbols-outlined text-lg leading-none">
                  fast_forward
                </span>
              </button>
            </div>

            {/* Speed Selector */}
            <div className="relative">
              <select
                value={playbackSpeed}
                onChange={(e) => setPlaybackSpeed(e.target.value)}
                className="appearance-none bg-surface-container text-on-surface border border-outline-variant/40 rounded-lg pl-space-md pr-space-lg py-space-xs font-mono text-label-code focus:outline-none focus:border-primary cursor-pointer hover:border-outline transition-colors"
              >
                <option value="1x">Rate: 1x (0.5 fps)</option>
                <option value="2x">Rate: 2x (1.0 fps)</option>
                <option value="4x">Rate: 4x (2.0 fps)</option>
                <option value="8x">Rate: 8x (4.0 fps)</option>
              </select>
              <span className="material-symbols-outlined text-on-surface-variant absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-sm">
                expand_more
              </span>
            </div>

            {/* Sync Badge */}
            <div className="hidden sm:flex items-center gap-space-xs px-space-md py-space-xs bg-surface-container rounded-lg border border-primary/30 text-primary font-mono text-label-code shadow-[0_0_8px_rgba(76,215,246,0.15)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              <span className="font-semibold tracking-wide">
                SYNC: GOES-16 Band 13 Ch 10.3μm Clean IR
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* TIMELINE SCRUBBER                                         */}
      {/* ========================================================= */}
      <section className="w-full bg-surface-container-low/70 border-b border-outline-variant/20 px-gutter py-space-md">
        <div className="w-full max-w-[1680px] mx-auto space-y-space-sm">
          {/* Scrubber Bar Top Row: Label, Slider, Counter */}
          <div className="flex flex-col md:flex-row items-center gap-space-md w-full">
            {/* Timeline Label */}
            <div className="flex items-center gap-space-xs font-mono text-headline-sm text-primary font-bold min-w-[110px]">
              <span className="material-symbols-outlined text-xl">
                av_timer
              </span>
              <span>
                t=0{currentFrame < 10 ? "0" : ""}
                {currentFrame}h
              </span>
            </div>

            {/* Range Slider Scrubber Input */}
            <div className="flex-1 w-full relative flex items-center">
              <input
                type="range"
                min={0}
                max={63}
                value={currentFrame}
                onChange={(e) => setCurrentFrame(Number(e.target.value))}
                className="w-full h-2 bg-surface-container-highest rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none transition-all hover:bg-surface-container-high"
              />
            </div>

            {/* Frame Counter */}
            <div className="font-mono text-body-sm text-on-surface-variant bg-surface-container px-space-md py-1 rounded-md border border-outline-variant/30 whitespace-nowrap min-w-[120px] text-center">
              Frame{" "}
              <span className="text-primary font-bold">{currentFrame + 1}</span>{" "}
              / 64
            </div>
          </div>

          {/* Timeline Key Milestone Markers */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-space-xs font-mono text-label-code pt-1">
            {/* Marker 1: Genesis */}
            <div
              onClick={() => setCurrentFrame(0)}
              className="cursor-pointer group flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-outline group-hover:bg-primary transition-colors"></span>
              <span>t-0h (GENESIS)</span>
            </div>

            {/* Marker 2: Tropical Storm */}
            <div
              onClick={() => setCurrentFrame(24)}
              className="cursor-pointer group flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-outline group-hover:bg-primary transition-colors"></span>
              <span>t-24h (TROPICAL STORM)</span>
            </div>

            {/* Marker 3: Rapid Intensification (Tertiary Token) */}
            <div
              onClick={() => setCurrentFrame(48)}
              className="cursor-pointer group flex items-center gap-1.5 text-tertiary hover:opacity-90 transition-opacity"
            >
              <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
              <span className="font-bold underline decoration-tertiary/50 underline-offset-4">
                t-48h (RAPID INTENSIFICATION)
              </span>
            </div>

            {/* Marker 4: Landfall (Error Token) */}
            <div
              onClick={() => setCurrentFrame(63)}
              className="cursor-pointer group flex items-center gap-1.5 text-error hover:opacity-90 justify-end transition-opacity"
            >
              <span className="w-2 h-2 rounded-full bg-error"></span>
              <span className="font-bold">t-64h (LANDFALL CAT 4)</span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* VALIDATION INFO BAR                                       */}
      {/* ========================================================= */}
      <section className="w-full bg-surface-container-lowest/80 border-b border-outline-variant/20 px-gutter py-space-xs font-mono text-label-code">
        <div className="w-full max-w-[1680px] mx-auto flex flex-wrap items-center justify-between gap-space-sm text-on-surface-variant">
          {/* Left: Lock Badge */}
          <div className="flex items-center gap-space-md">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-tertiary/15 border border-tertiary/40 text-tertiary font-bold tracking-wider uppercase">
              <span className="material-symbols-outlined text-sm leading-none">
                lock
              </span>
              VALIDATION DATASET
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm text-primary">
                alt_route
              </span>
              <span>Split strategy: </span>
              <strong className="text-on-surface">Grouped by storm ID</strong>
            </span>
          </div>

          {/* Right: Ground Truth Verification */}
          <div className="flex items-center gap-space-xs">
            <span className="material-symbols-outlined text-primary text-base">
              verified
            </span>
            <span className="font-semibold text-on-surface tracking-wide">
              NOAA HURDAT2 BEST-TRACK GROUND TRUTH
            </span>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* MAIN CONTENT: 4-COLUMN GRID (3 COLS CHART + 1 COL SIDEBAR) */}
      {/* ========================================================= */}
      <main className="w-full max-w-[1680px] mx-auto p-gutter space-y-gutter flex-1">
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-gutter items-stretch">
          {/* LEFT: INTENSITY TRAJECTORY CHART (xl:col-span-3) */}
          <section className="xl:col-span-3 bg-surface-container-low rounded-xl border border-outline-variant/30 p-space-lg flex flex-col justify-between relative shadow-lg overflow-hidden">
            {/* Chart Header & Legend */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md mb-space-md">
              <div>
                <div className="flex items-center gap-space-xs text-headline-sm font-bold font-inter text-on-surface">
                  <span className="material-symbols-outlined text-primary text-xl">
                    show_chart
                  </span>
                  <h2>Observed vs Inferred Track</h2>
                </div>
                <p className="text-body-sm text-on-surface-variant font-inter">
                  Continuous Intensity Trajectory & Rapid Intensification Zone
                </p>
              </div>

              {/* Chart Legend */}
              <div className="flex flex-wrap items-center gap-space-md font-mono text-label-code">
                {/* Predicted */}
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-primary rounded-full inline-block"></span>
                  <span className="text-on-surface font-medium">Predicted</span>
                </div>
                {/* Ground Truth */}
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-0.5 border-b-2 border-dashed border-on-surface inline-block"></span>
                  <span className="text-on-surface font-medium">Ground Truth</span>
                </div>
                {/* RI Zone */}
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-tertiary/20 border border-tertiary/60 rounded-xs inline-block"></span>
                  <span className="text-tertiary font-semibold">RI Zone</span>
                </div>
              </div>
            </div>

            {/* Floating Inspect Tooltip HUD */}
            <div className="w-full flex justify-end mb-space-xs">
              <div className="bg-surface-container-lowest/90 border border-primary/40 rounded-lg p-2.5 sm:p-3 shadow-xl backdrop-blur-md font-mono text-label-code flex flex-wrap items-center gap-space-md">
                <div className="flex items-center gap-1.5 text-primary font-bold">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span>TIME: {inspectData.timeLabel}</span>
                </div>
                <span className="text-outline-variant hidden sm:inline">•</span>
                <span className="text-on-surface-variant">{inspectData.timestamp}</span>
                <span className="text-outline-variant hidden sm:inline">•</span>
                <div className="flex items-center gap-1">
                  <span className="text-on-surface-variant">PRED:</span>
                  <span className="text-primary font-bold">{inspectData.pred.toFixed(1)} KTS</span>
                </div>
                <span className="text-outline-variant hidden sm:inline">•</span>
                <div className="flex items-center gap-1">
                  <span className="text-on-surface-variant">TRUTH:</span>
                  <span className="text-on-surface font-bold">{inspectData.truth.toFixed(1)} KTS</span>
                </div>
                <span className="text-outline-variant hidden sm:inline">•</span>
                <div className="flex items-center gap-1">
                  <span className="text-on-surface-variant">Δ:</span>
                  <span
                    className={`font-bold ${
                      inspectData.delta < 0 ? "text-secondary" : "text-tertiary"
                    }`}
                  >
                    {inspectData.delta > 0
                      ? `+${inspectData.delta.toFixed(1)}`
                      : inspectData.delta.toFixed(1)}{" "}
                    kts
                  </span>
                </div>
              </div>
            </div>

            {/* SVG Chart Area */}
            <div className="w-full overflow-x-auto select-none">
              <svg
                viewBox="0 0 1000 300"
                className="w-full h-auto min-w-[720px] overflow-visible"
              >
                <defs>
                  {/* RI Zone gradient */}
                  <linearGradient id="riGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffb95f" stopOpacity="0.30" />
                    <stop offset="100%" stopColor="#ffb95f" stopOpacity="0.03" />
                  </linearGradient>

                  {/* Predicted area glow gradient */}
                  <linearGradient id="predGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4cd7f6" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#4cd7f6" stopOpacity="0.00" />
                  </linearGradient>
                </defs>

                {/* Y-Axis Grid Lines & Labels */}
                <g className="grid-lines">
                  {/* 140 kts */}
                  <text
                    x="50"
                    y="39"
                    fill="#869397"
                    fontSize="11"
                    fontFamily="JetBrains Mono"
                    textAnchor="end"
                  >
                    140 kts
                  </text>
                  <line
                    x1="65"
                    y1="35"
                    x2="960"
                    y2="35"
                    stroke="#3d494c"
                    strokeDasharray="4,4"
                    opacity="0.45"
                  />

                  {/* 110 kts */}
                  <text
                    x="50"
                    y="89"
                    fill="#869397"
                    fontSize="11"
                    fontFamily="JetBrains Mono"
                    textAnchor="end"
                  >
                    110 kts
                  </text>
                  <line
                    x1="65"
                    y1="85"
                    x2="960"
                    y2="85"
                    stroke="#3d494c"
                    strokeDasharray="4,4"
                    opacity="0.45"
                  />

                  {/* 80 kts */}
                  <text
                    x="50"
                    y="139"
                    fill="#869397"
                    fontSize="11"
                    fontFamily="JetBrains Mono"
                    textAnchor="end"
                  >
                    80 kts
                  </text>
                  <line
                    x1="65"
                    y1="135"
                    x2="960"
                    y2="135"
                    stroke="#3d494c"
                    strokeDasharray="4,4"
                    opacity="0.45"
                  />

                  {/* 50 kts */}
                  <text
                    x="50"
                    y="189"
                    fill="#869397"
                    fontSize="11"
                    fontFamily="JetBrains Mono"
                    textAnchor="end"
                  >
                    50 kts
                  </text>
                  <line
                    x1="65"
                    y1="185"
                    x2="960"
                    y2="185"
                    stroke="#3d494c"
                    strokeDasharray="4,4"
                    opacity="0.45"
                  />

                  {/* 20 kts */}
                  <text
                    x="50"
                    y="239"
                    fill="#869397"
                    fontSize="11"
                    fontFamily="JetBrains Mono"
                    textAnchor="end"
                  >
                    20 kts
                  </text>
                  <line
                    x1="65"
                    y1="235"
                    x2="960"
                    y2="235"
                    stroke="#3d494c"
                    strokeDasharray="4,4"
                    opacity="0.45"
                  />
                </g>

                {/* RI Gradient Zone from x=520 to x=780 */}
                <g className="ri-zone">
                  <rect
                    x="520"
                    y="30"
                    width="260"
                    height="215"
                    fill="url(#riGradient)"
                    rx="4"
                  />
                  {/* RI boundary markers */}
                  <line
                    x1="520"
                    y1="30"
                    x2="520"
                    y2="245"
                    stroke="#ffb95f"
                    strokeWidth="1.2"
                    strokeDasharray="4,3"
                    opacity="0.75"
                  />
                  <line
                    x1="780"
                    y1="30"
                    x2="780"
                    y2="245"
                    stroke="#ffb95f"
                    strokeWidth="1.2"
                    strokeDasharray="4,3"
                    opacity="0.75"
                  />
                  {/* RI Annotation text */}
                  <text
                    x="650"
                    y="48"
                    fill="#ffb95f"
                    fontSize="10.5"
                    fontWeight="700"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono"
                    letterSpacing="0.06em"
                  >
                    ⚡ RAPID INTENSIFICATION (RI) ZONE (+45 kts / 24h)
                  </text>
                </g>

                {/* Ground Truth Path (White Dashed Line) */}
                <path
                  d="M 65,235 C 150,232 220,228 300,208 C 380,182 450,162 520,142 C 570,122 620,82 680,60 C 705,51 720,50 730,50 C 750,50 770,72 780,92 C 820,142 860,188 910,218 C 930,228 945,234 960,238"
                  fill="none"
                  stroke="#dee2f6"
                  strokeWidth="2"
                  strokeDasharray="6,4"
                  opacity="0.85"
                />

                {/* Predicted Area Gradient Fill */}
                <path
                  d="M 65,232 C 150,230 220,225 300,205 C 380,185 450,165 520,145 C 570,125 620,85 680,61 C 705,53 720,52 730,52 C 750,52 770,75 780,95 C 820,145 860,185 910,215 C 930,225 945,232 960,235 L 960,245 L 65,245 Z"
                  fill="url(#predGlow)"
                />

                {/* Predicted Path (Cyan Solid Curve, stroke-width 3) */}
                <path
                  d="M 65,232 C 150,230 220,225 300,205 C 380,185 450,165 520,145 C 570,125 620,85 680,61 C 705,53 720,52 730,52 C 750,52 770,75 780,95 C 820,145 860,185 910,215 C 930,225 945,232 960,235"
                  fill="none"
                  stroke="#4cd7f6"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Peak Marker at x=730: Circle + "PEAK: 130 kts" tooltip */}
                <g className="peak-marker">
                  <circle
                    cx="730"
                    cy="50"
                    r="5"
                    fill="#dee2f6"
                    stroke="#0e1321"
                    strokeWidth="2"
                  />
                  <g transform="translate(730, 24)">
                    <rect
                      x="-46"
                      y="-18"
                      width="92"
                      height="20"
                      rx="4"
                      fill="#161b2a"
                      stroke="#dee2f6"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="-4"
                      fill="#dee2f6"
                      fontSize="10"
                      fontWeight="700"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono"
                    >
                      PEAK: 130 kts
                    </text>
                  </g>
                </g>

                {/* Scrub Cursor (Vertical line at scrub position with dot) */}
                <g className="scrub-cursor">
                  <line
                    x1={inspectData.cursorX}
                    y1="22"
                    x2={inspectData.cursorX}
                    y2="252"
                    stroke="#4cd7f6"
                    strokeWidth="1.5"
                    strokeDasharray="4,2"
                  />
                  {/* Cursor Dot Intersection on Predicted Path */}
                  <circle
                    cx={inspectData.cursorX}
                    cy={inspectData.cursorY}
                    r="11"
                    fill="#4cd7f6"
                    opacity="0.25"
                  />
                  <circle
                    cx={inspectData.cursorX}
                    cy={inspectData.cursorY}
                    r="5"
                    fill="#4cd7f6"
                    stroke="#090e1c"
                    strokeWidth="2"
                  />
                </g>

                {/* X-Axis Baseline & Labels */}
                <g className="x-axis">
                  <line
                    x1="65"
                    y1="250"
                    x2="960"
                    y2="250"
                    stroke="#3d494c"
                    strokeWidth="1"
                  />
                  <text
                    x="65"
                    y="274"
                    fill="#869397"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono"
                    textAnchor="start"
                  >
                    AUG 26 12Z
                  </text>
                  <text
                    x="300"
                    y="274"
                    fill="#869397"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono"
                    textAnchor="middle"
                  >
                    AUG 27 18Z
                  </text>
                  <text
                    x="520"
                    y="274"
                    fill="#ffb95f"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    AUG 28 18Z (RI Start)
                  </text>
                  <text
                    x="730"
                    y="274"
                    fill="#ffb4ab"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    AUG 29 18Z (Landfall)
                  </text>
                  <text
                    x="960"
                    y="274"
                    fill="#869397"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono"
                    textAnchor="end"
                  >
                    AUG 31 06Z
                  </text>
                </g>
              </svg>
            </div>
          </section>

          {/* RIGHT SIDEBAR: STORM OVERVIEW (xl:col-span-1) */}
          <aside className="xl:col-span-1 bg-surface-container-low rounded-xl border border-outline-variant/30 p-space-lg flex flex-col justify-between shadow-lg">
            <div className="space-y-space-md">
              {/* Category Badge (Error Token) */}
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-error-container/40 border border-error/50 text-error font-mono text-label-code font-bold tracking-wider uppercase">
                  <span className="w-2 h-2 rounded-full bg-error animate-pulse" />
                  {activeStorm.category}
                </span>
                <span className="font-mono text-label-code text-on-surface-variant">
                  {activeStorm.code}
                </span>
              </div>

              {/* Storm Title & Identification */}
              <div>
                <h3 className="text-headline-lg font-bold font-inter text-on-surface tracking-tight">
                  IDA ({activeStorm.code})
                </h3>
                <div className="font-mono text-label-code text-primary flex items-center gap-1 mt-0.5">
                  <span className="material-symbols-outlined text-sm">
                    navigation
                  </span>
                  <span>Basin: NATL / WMO 78546</span>
                </div>
              </div>

              {/* Description */}
              <p className="text-body-sm text-on-surface-variant leading-relaxed font-inter">
                {activeStorm.description}
              </p>

              {/* 2x2 Metric Grid */}
              <div className="grid grid-cols-2 gap-space-sm pt-space-xs">
                {/* Metric 1: Total Track Duration */}
                <div className="bg-surface-container rounded-lg p-space-sm border border-outline-variant/30">
                  <div className="font-inter text-body-sm text-on-surface-variant line-clamp-1">
                    Total Track Duration
                  </div>
                  <div className="font-mono text-telemetry-lg font-bold text-on-surface mt-0.5">
                    {activeStorm.duration}
                  </div>
                  <div className="font-mono text-label-meta text-on-surface-variant mt-0.5">
                    {activeStorm.durationSub}
                  </div>
                </div>

                {/* Metric 2: Peak Intensity */}
                <div className="bg-surface-container rounded-lg p-space-sm border border-outline-variant/30">
                  <div className="font-inter text-body-sm text-on-surface-variant line-clamp-1">
                    Peak Intensity
                  </div>
                  <div className="font-mono text-telemetry-lg font-bold text-error mt-0.5">
                    {activeStorm.peakIntensity}
                  </div>
                  <div className="font-mono text-label-meta text-on-surface-variant mt-0.5">
                    {activeStorm.peakPressure}
                  </div>
                </div>

                {/* Metric 3: Track MAE */}
                <div className="bg-surface-container rounded-lg p-space-sm border border-outline-variant/30">
                  <div className="font-inter text-body-sm text-on-surface-variant line-clamp-1">
                    Track MAE
                  </div>
                  <div className="font-mono text-telemetry-lg font-bold text-primary mt-0.5">
                    {activeStorm.mae}
                  </div>
                  <div className="font-mono text-label-meta text-on-surface-variant mt-0.5">
                    {activeStorm.maeCi}
                  </div>
                </div>

                {/* Metric 4: Temporal Recurrent Gain */}
                <div className="bg-surface-container rounded-lg p-space-sm border border-outline-variant/30">
                  <div className="font-inter text-body-sm text-on-surface-variant line-clamp-1">
                    Temporal Gain
                  </div>
                  <div className="font-mono text-telemetry-lg font-bold text-secondary mt-0.5">
                    {activeStorm.recurrentGain}
                  </div>
                  <div className="font-mono text-label-meta text-on-surface-variant mt-0.5">
                    {activeStorm.recurrentCompare}
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Footer */}
            <div className="pt-space-md border-t border-outline-variant/30 mt-space-md">
              <div className="flex items-center gap-space-xs text-on-surface-variant font-mono text-label-code">
                <span className="material-symbols-outlined text-primary text-base">
                  cloud_sync
                </span>
                <span>{activeStorm.archivedText}</span>
              </div>
            </div>
          </aside>
        </div>

        {/* ========================================================= */}
        {/* BOTTOM: MULTI-FRAME TEMPORAL SEQUENCE FILMSTRIP           */}
        {/* ========================================================= */}
        <section className="bg-surface-container-low rounded-xl border border-outline-variant/30 p-space-lg shadow-lg space-y-space-md">
          {/* Filmstrip Header & Window Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md border-b border-outline-variant/20 pb-space-md">
            <div>
              <h3 className="text-headline-md font-bold font-inter text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-2xl">
                  movie
                </span>
                Multi-Frame Temporal Sequence Filmstrip
              </h3>
              <p className="text-body-sm text-on-surface-variant font-inter">
                6-Step Consecutive Infrared IR Window (10.3 μm) with 3-hour delta stepping
              </p>
            </div>

            {/* Window Navigation */}
            <div className="flex items-center gap-space-xs self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setFilmstripWindowIndex((w) => Math.max(0, w - 1))}
                className="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface border border-outline-variant/30 transition-colors focus:outline-none"
                title="Previous temporal sequence window"
              >
                <span className="material-symbols-outlined text-lg leading-none">
                  arrow_back
                </span>
              </button>

              <span className="px-3 py-1 bg-surface-container rounded-lg border border-outline-variant/30 font-mono text-label-code text-primary font-semibold">
                WINDOW: T-15H → T0 (CURRENT)
              </span>

              <button
                type="button"
                onClick={() => setFilmstripWindowIndex((w) => w + 1)}
                className="p-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface border border-outline-variant/30 transition-colors focus:outline-none"
                title="Next temporal sequence window"
              >
                <span className="material-symbols-outlined text-lg leading-none">
                  arrow_forward
                </span>
              </button>
            </div>
          </div>

          {/* 6 Filmstrip Cards in Grid (lg:grid-cols-6) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-space-md">
            {FILMSTRIP_CARDS.map((card) => {
              const isSelected = card.frameIndex === currentFrame;

              return (
                <div
                  key={card.stepIndex}
                  onClick={() => setCurrentFrame(card.frameIndex)}
                  className={`bg-surface-container rounded-xl overflow-hidden flex flex-col transition-all cursor-pointer group ${
                    card.isCurrent
                      ? "ring-2 ring-primary border-primary shadow-[0_0_16px_rgba(76,215,246,0.3)]"
                      : isSelected
                      ? "ring-2 ring-secondary border-secondary"
                      : "border border-outline-variant/30 hover:border-outline hover:shadow-md"
                  }`}
                >
                  {/* Card Header */}
                  <div className="px-3 py-1.5 bg-surface-container-high flex items-center justify-between border-b border-outline-variant/20 font-mono text-label-code">
                    <span
                      className={`font-bold ${
                        card.isCurrent
                          ? "text-primary"
                          : "text-on-surface"
                      }`}
                    >
                      {card.timeLabel}
                    </span>
                    <span className="text-on-surface-variant text-label-meta">
                      {card.date}
                    </span>
                  </div>

                  {/* Satellite IR Imagery */}
                  <div className="relative w-full aspect-square bg-surface-container-lowest overflow-hidden">
                    {/* Native img tag as per Rule 9 */}
                    <img
                      src={card.imgUrl}
                      alt={`GOES-16 IR Window ${card.timeLabel}`}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />

                    {/* Gradient overlay from bottom */}
                    <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/90 via-transparent to-transparent pointer-events-none" />

                    {/* Eye status badge */}
                    <div className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-surface-container-highest/90 backdrop-blur-xs text-on-surface font-mono text-label-meta border border-outline-variant/30 flex items-center gap-1 shadow">
                      <span className="material-symbols-outlined text-[12px] text-primary leading-none">
                        visibility
                      </span>
                      <span>{card.eyeStatus}</span>
                    </div>

                    {/* Last card badge: "CURRENT INSPECTION" */}
                    {card.isCurrent && (
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-primary text-on-primary font-mono text-[9px] font-bold uppercase tracking-wider shadow-[0_0_10px_rgba(76,215,246,0.7)] animate-pulse">
                        CURRENT INSPECTION
                      </div>
                    )}
                  </div>

                  {/* Card Body: Estimated Wind Speed & Delta */}
                  <div className="p-3 bg-surface-container-low flex flex-col justify-between flex-1 border-t border-outline-variant/20">
                    <div className="flex items-baseline justify-between font-mono text-label-meta">
                      <span className="text-on-surface-variant">EST. SPEED</span>
                      <span className="text-secondary font-semibold">
                        {card.delta}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-1 font-mono">
                      <span className="text-headline-sm font-bold text-primary">
                        {card.speed}
                      </span>
                      <span className="text-body-sm text-on-surface-variant font-inter">
                        kts
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
