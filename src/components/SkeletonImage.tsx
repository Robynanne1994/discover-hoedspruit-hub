import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * A picture that shows the shared skeleton until it has loaded. It fills its
 * parent, which must be positioned (relative) and clip its own corners.
 */
const SkeletonImage = ({ src, alt, lazy = false }: { src: string; alt: string; lazy?: boolean }) => {
  const ref = useRef<HTMLImageElement>(null);
  const [settled, setSettled] = useState(false);

  // A cached picture can finish before React attaches onLoad.
  useEffect(() => {
    setSettled(!!ref.current?.complete && (ref.current?.naturalWidth ?? 0) > 0);
  }, [src]);

  return (
    <>
      {!settled && (
        <Skeleton data-testid="image-skeleton" aria-hidden style={{ position: "absolute", inset: 0, borderRadius: 0 }} />
      )}
      <img
        ref={ref}
        src={src}
        alt={alt}
        loading={lazy ? "lazy" : undefined}
        onLoad={() => setSettled(true)}
        onError={() => setSettled(true)}
        className="transition-opacity duration-200 motion-reduce:transition-none"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: settled ? 1 : 0 }}
      />
    </>
  );
};

export default SkeletonImage;
