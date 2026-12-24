import type { Attachment } from "svelte/attachments";

/**
 * Usage:
 *
 *   <input bind:value {@attach revertOnEscape(() => previousValue)} />
 */
export default function revertOnEscape(
  getPrevious: () => string,
): Attachment<HTMLInputElement | HTMLTextAreaElement> {
  return (el) => {
    function onKeydown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        el.value = getPrevious();
        el.dispatchEvent(new InputEvent("input"));
        e.preventDefault();
        setTimeout(() => {
          el.blur();
        }, 0);
      }
    }
    (el as HTMLElement).addEventListener("keydown", onKeydown);
    return () => (el as HTMLElement).removeEventListener("keydown", onKeydown);
  };
}
