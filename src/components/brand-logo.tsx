export function BrandLogo({ className = "h-16 w-auto sm:h-20" }: { className?: string }) {
  return (
    // The mark is a sized logo, not a content image.
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo.webp" alt="" width={720} height={591} className={className} />
  );
}
