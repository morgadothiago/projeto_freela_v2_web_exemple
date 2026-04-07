interface StepIndicatorProps {
  total: number;
  current: number; // 1-based
}

export function StepIndicator({ total, current }: StepIndicatorProps) {
  return (
    <div className="flex items-center gap-1.5 mb-6">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1 rounded-full transition-all ${
            i < current ? 'bg-orange-500 w-8' : 'bg-gray-200 w-6'
          }`}
        />
      ))}
    </div>
  );
}
