<script lang="ts">
  import ImageViewer from "./ImageViewer.svelte";
  import src from "../../../../demo-apps/phaser/public/assets/sprites/phaser3-logo.png";
</script>

<div
  style:max-width="500px"
  style:height="500px"
  style:max-height="calc(100vh - 2rem)"
>
  <ImageViewer {src} />
</div>
