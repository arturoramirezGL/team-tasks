import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Builds one `className` string from mixed inputs (strings, objects, arrays,
 * falsy flags). `clsx` flattens and drops false/null/undefined; `tailwind-merge`
 * then resolves conflicting Tailwind utilities so a single winning class remains
 * per category (for example `p-2` + `p-4` becomes `p-4`).
 */
export function mergeClassNames(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
