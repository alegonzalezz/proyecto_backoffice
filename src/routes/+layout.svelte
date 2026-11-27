<script lang="ts">
	import '../app.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';

	let { children, data }: { children: Snippet; data: LayoutData } = $props();

	const navItems = [
		{ href: '/citas', label: 'Citas' },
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
			{#if data.userEmail}
				<div class="user-bar">
					<span class="user-email" title={data.userEmail}>{data.userEmail}</span>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
					<a href="/cdn-cgi/access/logout" rel="external" class="logout-link">Salir</a>
				</div>
			{/if}
		</div>
	</header>

	<main class="main-content">
		{@render children()}
	</main>

	<footer class="footer">Backoffice interno</footer>
</div>
