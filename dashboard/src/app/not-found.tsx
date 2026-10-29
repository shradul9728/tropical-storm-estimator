import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
      <p className="text-6xl mb-4">🌊</p>
      <h1 className="text-3xl font-bold text-gray-900 mb-2">
        404 — Page Not Found
      </h1>
      <p className="text-gray-600 mb-6 max-w-md">
        This page seems to have been swept away by a storm. Let&apos;s get you
        back on track.
      </p>
      <div className="flex gap-4">
        <Link
          href="/"
          className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          Go Home
        </Link>
        <Link
          href="/explorer"
          className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
        >
          Storm Explorer
        </Link>
      </div>
    </div>
  );
}

