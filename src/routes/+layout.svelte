<script lang="ts">
	import '../app.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';

	let { children, data }: { children: Snippet; data: LayoutData } = $props();

	const STORAGE_KEY = 'backoffice_sidebar_collapsed';

	let collapsed = $state(false);
	let mobileOpen = $state(false);

	$effect(() => {
		try {
			const saved = window.localStorage.getItem(STORAGE_KEY);
			if (saved === 'true') {
				collapsed = true;
			}
		} catch {
			// ignorar si localStorage no está disponible
		}
	});

	function toggleSidebar() {
		if (window.matchMedia('(max-width: 768px)').matches) {
			mobileOpen = !mobileOpen;
			return;
		}
		collapsed = !collapsed;
		try {
			window.localStorage.setItem(STORAGE_KEY, String(collapsed));
		} catch {
			// ignorar
		}
	}

	function closeMobile() {
		mobileOpen = false;
	}

	const navItems = [
		{ href: '/', label: 'Inicio', icon: 'home', exact: true },
		{ href: '/citas', label: 'Citas', icon: 'calendar', exact: false },
		{ href: '/empleados', label: 'Empleados', icon: 'users', exact: false },
		{ href: '/clientes', label: 'Clientes', icon: 'building', exact: false },
		{ href: '/herramientas', label: 'Herramientas', icon: 'wrench', exact: false },
		{ href: '/proveedores', label: 'Proveedores', icon: 'truck', exact: false }
	] as const;

	function isActive(href: string, exact: boolean): boolean {
		if (exact) return page.url.pathname === href;
		return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
	}
</script>

<a href="#main-content" class="skip-link">Saltar al contenido principal</a>

<div class="app-shell" class:is-collapsed={collapsed} class:is-mobile-open={mobileOpen}>
	{#if mobileOpen}
		<button type="button" class="sidebar-backdrop" aria-label="Cerrar menú" onclick={closeMobile}
		></button>
	{/if}

	<aside class="sidebar" aria-label="Menú lateral">
		<div class="sidebar-header">
			<a href={resolve('/')} class="sidebar-brand" title="Backoffice" onclick={closeMobile}>
				<span class="sidebar-brand-mark" aria-hidden="true">B</span>
				<span class="sidebar-brand-info">
					<span class="sidebar-brand-text">Backoffice</span>
					<span class="sidebar-brand-sub">Gestión interna</span>
				</span>
			</a>
		</div>

		<nav class="sidebar-nav" aria-label="Navegación principal">
			<span class="sidebar-section-label">Navegación</span>
			{#each navItems as item (item.href)}
				<a
					href={resolve(item.href)}
					class="sidebar-link"
					aria-current={isActive(item.href, item.exact) ? 'page' : undefined}
					data-label={item.label}
					title={collapsed ? item.label : undefined}
					onclick={closeMobile}
				>
					<span class="sidebar-icon" aria-hidden="true">
						{#if item.icon === 'home'}
							<svg
								viewBox="0 0 24 24"
								width="19"
								height="19"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path d="M3 10.5 12 3l9 7.5" />
								<path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
							</svg>
						{:else if item.icon === 'calendar'}
							<svg
								viewBox="0 0 24 24"
								width="19"
								height="19"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<rect x="3" y="4" width="18" height="18" rx="2" />
								<line x1="16" y1="2" x2="16" y2="6" />
								<line x1="8" y1="2" x2="8" y2="6" />
								<line x1="3" y1="10" x2="21" y2="10" />
							</svg>
						{:else if item.icon === 'users'}
							<svg
								viewBox="0 0 24 24"
								width="19"
								height="19"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
								<circle cx="9" cy="7" r="4" />
								<path d="M22 21v-2a4 4 0 0 0-3-3.87" />
								<path d="M16 3.13a4 4 0 0 1 0 7.75" />
							</svg>
						{:else if item.icon === 'building'}
							<svg
								viewBox="0 0 24 24"
								width="19"
								height="19"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<rect x="4" y="3" width="16" height="18" rx="2" />
								<path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M9 21v-3h6v3" />
							</svg>
						{:else if item.icon === 'truck'}
							<svg
								viewBox="0 0 24 24"
								width="19"
								height="19"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path d="M10 17h4V5H2v12h3" />
								<path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1" />
								<circle cx="7.5" cy="17.5" r="2.5" />
								<circle cx="17.5" cy="17.5" r="2.5" />
							</svg>
						{:else}
							<svg
								viewBox="0 0 24 24"
								width="19"
								height="19"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path
									d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
								/>
							</svg>
						{/if}
					</span>
					<span class="sidebar-label">{item.label}</span>
				</a>
			{/each}
		</nav>
	</aside>

	<div class="app-body">
		<header class="topbar">
			<div class="topbar-inner">
				<div class="topbar-left">
					<button
						type="button"
						class="sidebar-toggle-btn"
						onclick={toggleSidebar}
						title={collapsed ? 'Expandir menú lateral' : 'Achicar menú lateral'}
						aria-label={collapsed ? 'Expandir menú lateral' : 'Achicar menú lateral'}
						aria-expanded={!collapsed}
					>
						<svg
							viewBox="0 0 24 24"
							width="18"
							height="18"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						>
							<rect x="3" y="3" width="18" height="18" rx="3" />
							<line x1="9" y1="3" x2="9" y2="21" />
							{#if collapsed}
								<path d="m14 9 3 3-3 3" />
							{:else}
								<path d="m16 9-3 3 3 3" />
							{/if}
						</svg>
					</button>
				</div>

				{#if data.userEmail}
					<div class="user-bar">
						<span class="user-email" title={data.userEmail}>{data.userEmail}</span>
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
						<a href="/cdn-cgi/access/logout" rel="external" class="logout-link">Salir</a>
					</div>
				{/if}
			</div>
		</header>

		<main id="main-content" class="main-content" tabindex="-1">
			{@render children()}
		</main>

		<footer class="footer">Backoffice interno</footer>
	</div>
</div>
