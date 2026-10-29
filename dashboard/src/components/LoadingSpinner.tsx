export default function LoadingSpinner({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center p-8" role="status" aria-label={text}>
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-200 border-t-blue-600 mb-3" />
      <p className="text-gray-500 text-sm">{text}</p>
    </div>
  );
}

