<script lang="ts">
  import { onDestroy } from "svelte";

  type Props = {
    value?: boolean; // Toggled while the upload is being prepared
    upload?: { id: string; dataUrl: string };
    revoke?: string[];
    check: () => void;
    setURL: (id: string, url: string) => void;
  };
  let { value, upload, revoke, check, setURL }: Props = $props();

  let latest: string | undefined;

  $effect(() => {
    if (value === undefined) {
      return;
    }
    const timer = setTimeout(() => requestAnimationFrame(() => check()), 50);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    if (!upload) {
      return;
    }
    try {
      const { id, dataUrl } = upload;
      const pos = dataUrl.indexOf(",");
      const type = dataUrl.slice(5, pos).replace(";base64", "");
      const bytes = Uint8Array.fromBase64(dataUrl.slice(pos + 1));
      const url = URL.createObjectURL(new Blob([bytes], { type }));
      latest = url;
      setURL(id, url);
    } catch (err) {
      console.error(new Error("Blob transfer failed", { cause: err }));
      return;
    }
  });

  $effect(() => {
    for (const url of revoke ?? []) {
      URL.revokeObjectURL(url);
    }
  });

  onDestroy(() => {
    if (latest) {
      URL.revokeObjectURL(latest);
    }
  });
</script>
