
import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circle' | 'rect';
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', variant = 'text' }) => {
  const baseStyles = "animate-pulse bg-slate-200 dark:bg-slate-700";
  const variantStyles = {
    text: "h-3 w-full rounded",
    circle: "rounded-full",
    rect: "rounded-lg"
  };

  return (
    <div className={`${baseStyles} ${variantStyles[variant]} ${className}`} />
  );
};
