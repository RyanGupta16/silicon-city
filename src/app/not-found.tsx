import Link from "next/link";

export default function NotFound() {
  return (
    <main id="content" data-station="contact" className="relative z-10 flex min-h-svh items-end px-(--gutter) pb-10 wide:items-center wide:pb-0">
      <div className="sheet pointer-events-auto max-w-md">
        <h1 className="display text-4xl">Page not found</h1>
        <p className="mt-4 leading-relaxed text-muted">This address doesn&apos;t exist. The projects and résumé are all on the home page.</p>
        <Link href="/" className="btn btn-solid mt-7">
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
