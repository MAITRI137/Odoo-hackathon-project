import { cn } from "@/lib/utils";

type SkeletonProps = {
  className?: string;
};

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-shimmer rounded-control bg-[linear-gradient(90deg,rgba(226,232,240,0.78)_25%,rgba(255,255,255,0.88)_37%,rgba(226,232,240,0.78)_63%)] bg-[length:400%_100%]",
        className
      )}
    />
  );
}
