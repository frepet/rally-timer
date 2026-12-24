<script lang="ts">
	import { Button } from 'flowbite-svelte';

	import { auth, login, logout } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';

	let { class: extraClass = '' }: { class?: string } = $props();
</script>

<Button
	color="alternative"
	size="xs"
	onclick={auth.isAuthenticated ? logout : login}
	class={extraClass}
>
	{auth.isAuthenticated ? t.logout : t.login}
</Button>
