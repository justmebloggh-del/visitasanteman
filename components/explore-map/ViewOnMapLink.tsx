import Link from "next/link";

/** Opens the Explore map on one place. Used only where the place has confirmed coordinates. */
export function ViewOnMapLink({ slug, className = "" }: { slug: string; className?: string }) {
  return (
    <Link href={`/explore-map?place=${encodeURIComponent(slug)}`} className={`inline-flex min-h-11 items-center text-sm font-medium text-lake-dark underline ${className}`}>
      View on the full map
    </Link>
  );
}
