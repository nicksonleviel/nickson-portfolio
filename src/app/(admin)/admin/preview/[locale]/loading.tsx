import { Skeleton } from "@/components/ui/skeleton";

export default function PreviewLoading() {
  return (
    <div role="status" aria-label="Loading preview" aria-busy="true" className="container-page py-16">
      <Skeleton className="h-12 w-2/3 max-w-xl" />
      <Skeleton className="mt-6 h-5 w-96 max-w-full" />
      <Skeleton className="mt-10 h-64" />
    </div>
  );
}
