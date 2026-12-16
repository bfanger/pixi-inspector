<script lang="ts" module>
  const limit = 100;
  // A Map iterates in insertion order: The first entry is the least recently used.
  const urls = new Map<string, string>(); // eslint-disable-line svelte/prefer-svelte-reactivity

  /**
   * Lookup the url and mark it as recently used.
   */
  export function getImage(id: string) {
    const src = urls.get(id);
    if (src !== undefined) {
      urls.delete(id);
      urls.set(id, src);
    }
    return src;
  }

  export function addImage(id: string, type: string, data: string) {
    const existing = getImage(id);
    if (existing !== undefined) {
      return existing;
    }
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
    const src = URL.createObjectURL(new Blob([bytes], { type }));
    urls.set(id, src);
    if (urls.size > limit) {
      const [oldestId, oldestSrc] = urls.entries().next().value!;
      urls.delete(oldestId);
      URL.revokeObjectURL(oldestSrc);
    }
    return src;
  }
</script>

<script lang="ts">
  /**
   * Converts images from the inspected page into blob urls.
   *
   * A blob url created by the inspected page can't be loaded from the DevTools (different origin).
   */
  type Props = {
    id?: string;
    value?:
      | { id: string; type: string; data: string }
      | { id: string; error: string }
      | null;
    /** src is null when the image is not (or no longer) in the cache */
    setURL: (id: string, src: string | null) => void;
  };
  let { id, value, setURL }: Props = $props();

  $effect(() => {
    if (!id) {
      return;
    }
    // The value of a previous image is kept when switching to an image with a known url.
    if (value?.id !== id) {
      if (getImage(id) === undefined) {
        setURL(id, null);
      }
    } else if ("error" in value) {
      console.warn(`Unable to display image: ${value.error}`);
    } else {
      setURL(id, addImage(id, value.type, value.data));
    }
  });
</script>
