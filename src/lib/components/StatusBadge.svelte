<script lang="ts">
	import { getEstadoMeta } from '#lib/format.ts';

	let { estado }: { estado: string } = $props();

	let meta = $derived(getEstadoMeta(estado));
</script>

<span class={`badge badge-${meta.variant}`}>{meta.label}</span>
