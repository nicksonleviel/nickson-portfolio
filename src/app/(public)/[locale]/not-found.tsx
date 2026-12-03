import { NotFoundView } from "@/components/public/views/simple-views";

// The locale is not available to not-found files; English is the default language.
export default function NotFound() {
  return <NotFoundView locale="en" base="public" />;
}
