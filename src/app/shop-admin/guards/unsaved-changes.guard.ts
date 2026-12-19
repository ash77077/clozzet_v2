import { CanDeactivateFn } from '@angular/router';
import { Signal } from '@angular/core';

export interface HasUnsavedChanges {
  /** True when the form has unsaved changes. */
  isDirty: Signal<boolean> | (() => boolean);
  /** Message shown to the user; falls back to a default. */
  unsavedMessage?: string;
}

/**
 * Prompts the user via `confirm()` when navigating away from a page
 * that reports unsaved changes.
 */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (!component) return true;
  const fn = component.isDirty as unknown as () => boolean;
  const dirty = typeof fn === 'function' ? fn() : !!fn;
  if (!dirty) return true;

  if (typeof window === 'undefined') return true;

  const message = component.unsavedMessage
    ?? 'You have unsaved changes. Leave anyway?';
  return window.confirm(message);
};
