import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { FieldError as ServerFieldError } from "../../api/client";
import type { FieldStatus } from "../../components/ui/TextField";

/**
 * Puts the backend's `errors[]` onto the matching form fields.
 * Returns true when at least one error was mapped.
 */
export const applyServerFieldErrors = <T extends FieldValues>(
  errors: ServerFieldError[],
  fields: ReadonlyArray<Path<T>>,
  setError: UseFormSetError<T>
): boolean => {
  let mapped = false;
  for (const { field, message } of errors) {
    const match = fields.find((name) => name === field);
    if (match) {
      setError(match, { type: "server", message }, { shouldFocus: !mapped });
      mapped = true;
    }
  }
  return mapped;
};

/**
 * Same rules as the Stitch prototype: an empty, untouched field stays neutral
 * until the form is submitted; otherwise it is valid or in error.
 */
export const getFieldStatus = (value: string, hasError: boolean, isSubmitted: boolean): FieldStatus => {
  if (value.trim().length === 0 && !isSubmitted) return "neutral";
  return hasError ? "error" : "valid";
};
