<script lang="ts" module>
  export { snippet };
</script>

<script lang="ts">
  import type { VDOM } from "./vdom.svelte";

  type Props = {
    vdom: VDOM;
  };
  let { vdom }: Props = $props();
</script>

<vdom.Component {...vdom.props} />

{#snippet snippet(nodes: VDOM[])}
  {#each nodes as node (node)}
    <node.Component {...node.props} />
  {/each}
{/snippet}
