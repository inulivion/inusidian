import * as React from "react";
import { cn } from "@/lib/utils";

export interface ComingSoonCardProps extends React.HTMLAttributes<HTMLDivElement> {
  imageSrc: string;
  imageAlt: string;
}

const ComingSoonCard = React.forwardRef<HTMLDivElement, ComingSoonCardProps>(
  ({ className, imageSrc, imageAlt, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "relative flex h-60 w-full items-center justify-center rounded-2xl bg-white text-[#888] shadow-[0_20px_40px_rgba(0,0,0,0.1)]",
          className,
        )}
        {...props}
      >
        <img
          src={imageSrc}
          alt={imageAlt}
          className="block max-h-full max-w-full object-contain object-center blur-sm"
        />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/50">
          <p>Coming soon...</p>
        </div>
      </div>
    );
  },
);

ComingSoonCard.displayName = "ComingSoonCard";

export { ComingSoonCard };
