<script lang="ts" module>
  let zooms = $state<Record<string, number>>({});
  type Point = { x: number; y: number };
  let offsets = $state<Record<string, Point>>({});
</script>

<script lang="ts">
  type Props = {
    src: string;
    /** Keeps the zoom & offset when the src changes */
    id?: string;
  };
  let { src, id }: Props = $props();
  let naturalWidth = $state(1);
  let naturalHeight = $state(1);
  let clientWidth = $state(1);
  let clientHeight = $state(1);
  let isDragging = false;
  let lastMousePos = { x: 0, y: 0 };

  let key = $derived(id ?? src);
  const margin = 8;
  let zoom = $derived(
    zooms[key] ??
      Math.min(
        1,
        (Math.max(128, clientWidth) - margin * 2) / naturalWidth,
        (Math.max(128, clientHeight) - margin * 2) / naturalHeight,
      ),
  );
  let offset = $derived(offsets[key] ?? { x: 0, y: 0 });
  let width = $derived(naturalWidth * zoom);
  let height = $derived(naturalHeight * zoom);
  let left = $derived(Math.round(clientWidth / 2 - width / 2 - offset.x));
  let top = $derived(Math.round(clientHeight / 2 - height / 2 - offset.y));
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="container"
  bind:clientWidth
  bind:clientHeight
  onwheel={(e) => {
    e.preventDefault();
    const zoomFactor = Math.exp(-e.deltaY * 0.003);
    offsets[key] = {
      x: offset.x * zoomFactor,
      y: offset.y * zoomFactor,
    };
    zooms[key] = zoom * zoomFactor;
  }}
  onmousedown={(e) => {
    if (e.button === 0 || e.button === 1) {
      isDragging = true;
      lastMousePos = { x: e.clientX, y: e.clientY };
      e.preventDefault();
    }
  }}
  onmousemove={(e) => {
    if (isDragging) {
      const deltaX = e.clientX - lastMousePos.x;
      const deltaY = e.clientY - lastMousePos.y;
      offsets[key] = {
        x: offset.x - deltaX,
        y: offset.y - deltaY,
      };
      lastMousePos = { x: e.clientX, y: e.clientY };
    }
  }}
  onmouseup={() => {
    isDragging = false;
  }}
  onmouseleave={() => {
    isDragging = false;
  }}
>
  <div
    class="panel"
    style:right="auto"
    style:width="{Math.max(0, left)}px"
  ></div>
  <div class="panel" style:left="{left + width}px"></div>
  <div
    class="panel"
    style:bottom="auto"
    style:height="{Math.max(0, top)}px"
  ></div>
  <div class="panel" style:top="{top + height}px"></div>
  {#key key}
    <img
      {src}
      alt=""
      class="image"
      style:top="{top}px"
      style:left="{left}px"
      style:width="{width}px"
      style:height="{height}px"
      onload={(e) => {
        const img = e.currentTarget as HTMLImageElement;
        naturalWidth = img.naturalWidth;
        naturalHeight = img.naturalHeight;
      }}
    />
  {/key}
</div>

<style>
  .container {
    position: relative;

    overflow: hidden;

    height: 100%;

    background: repeating-conic-gradient(#3a3a3a 0% 25%, #444 0% 50%) 0 0 / 32px
      32px;
    background-attachment: fixed;
    background-position: left bottom;
  }

  .image {
    position: absolute;
    border: 1px solid #6c6c6c;
    image-rendering: pixelated;
  }

  .panel {
    position: absolute;
    inset: 0;
    background: #333;
  }
</style>
