<script lang="ts">
	let {
		action = '?/eliminar',
		triggerLabel = 'Dar de baja',
		confirmTitle = '¿Confirmás esta baja lógica?',
		confirmMessage = 'El registro dejará de aparecer en los listados activos.',
		confirmButtonLabel = 'Confirmar baja'
	}: {
		action?: string;
		triggerLabel?: string;
		confirmTitle?: string;
		confirmMessage?: string;
		confirmButtonLabel?: string;
	} = $props();
</script>

<details class="confirm-delete">
	<summary class="btn btn-danger-outline">{triggerLabel}</summary>
	<div class="confirm-panel" role="region" aria-label={confirmTitle}>
		<p><strong>{confirmTitle}</strong><br />{confirmMessage}</p>
		<form method="POST" {action} class="confirm-panel-actions">
			<button type="submit" class="btn btn-danger btn-sm">{confirmButtonLabel}</button>
		</form>
	</div>
</details>
