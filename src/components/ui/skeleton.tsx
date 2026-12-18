import { cn } from "@/lib/utils";

// Warm sand #E4DBC6, a little darker than the #F4EFE3 image placeholder, so it
// reads as loading. The pulse stops when the visitor has Reduce Motion turned on.
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse motion-reduce:animate-none rounded-md bg-[#E4DBC6]", className)} {...props} />;
}

export { Skeleton };
