import { cn } from "@/lib/utils";

type CardProps = {
  title?: string;
  subtitle?: string;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
};

export function Card({
  title,
  subtitle,
  className,
  contentClassName,
  children
}: CardProps) {
  return (
    <section
      className={cn(
        "surface-panel animate-slideUpFade rounded-[18px] p-5 md:p-6",
        className
      )}
    >
      {title || subtitle ? (
        <div className="mb-5 flex flex-col gap-1">
          {title ? <h2 className="text-heading-md text-brand-text">{title}</h2> : null}
          {subtitle ? <p className="text-body text-brand-muted">{subtitle}</p> : null}
        </div>
      ) : null}
      <div className={contentClassName}>{children}</div>
    </section>
  );
}
