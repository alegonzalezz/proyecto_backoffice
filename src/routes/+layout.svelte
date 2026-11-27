<script lang="ts">
	import '../app.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	const navItems = [
		{ href: '/empleados', label: 'Empleados' },
		{ href: '/clientes', label: 'Clientes' },
		{ href: '/herramientas', label: 'Herramientas' }
	] as const;

	function isActive(href: string): boolean {
		return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
	}
</script>

<div class="app-shell">
	<header class="topbar">
		<div class="topbar-inner">
			<a href={resolve('/')} class="brand">Backoffice</a>
			<nav class="nav" aria-label="Navegación principal">
				{#each navItems as item (item.href)}
					<a
						href={resolve(item.href)}
						class="nav-link"
						aria-current={isActive(item.href) ? 'page' : undefined}
					>
						{item.label}
					</a>
				{/each}
			</nav>
		</div>
	</header>

	<main class="main-content">
		{@render children()}
	</main>

	<footer class="footer">Backoffice interno</footer>
</div>
