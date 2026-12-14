/** A "?ref=" code: lowercase letters, numbers and single hyphens. */
export const REF_CODE = /^(?=.{3,40}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type ViewMessage = { path: string; ref?: string; visit?: true };

/**
 * Decides what the browser reports for each page it opens. The code of the link the
 * visitor arrived through is remembered here, in the open tab's memory, and is gone
 * after a reload or when the tab closes. The first page opened with a code is the visit.
 */
export function createViewReporter() {
  let ref: string | null = null;
  return (path: string, search: string): ViewMessage => {
    const given = new URLSearchParams(search).get("ref")?.toLowerCase() ?? "";
    const visit = REF_CODE.test(given) && given !== ref;
    if (visit) ref = given;
    if (!ref) return { path };
    return visit ? { path, ref, visit: true } : { path, ref };
  };
}
