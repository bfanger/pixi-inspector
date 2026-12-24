<script lang="ts">
  type Props = {
    src?: string;
  };
  let { src }: Props = $props();

  let x = $state(0);
  let y = $state(0);
</script>

<svelte:window
  onmousemove={(e) => {
    x = e.clientX;
    y = e.clientY;
  }}
/>

{#if src}
  <img
    class="cursor-preview"
    {src}
    alt=""
    style:transform="translate({x}px, {y}px)"
  />
{/if}

<style>
  .cursor-preview {
    pointer-events: none;
    will-change: transform;

    position: fixed;
    top: 16px;
    left: 12px;

    width: 48px;
    height: 48px;

    backface-visibility: hidden;
  }
</style>
