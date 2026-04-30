import { Leaf } from 'lucide-react';

export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative w-14 h-14">
        <div className="absolute inset-0 border-4 border-primary-500/20 rounded-full" />
        <div className="absolute inset-0 border-4 border-transparent border-t-primary-500 rounded-full animate-spin" />
        <div className="absolute inset-2 flex items-center justify-center">
          <Leaf className="w-5 h-5 text-primary-400" />
        </div>
      </div>
      <p className="text-sm text-surface-400 animate-pulse">{message}</p>
    </div>
  );
}
