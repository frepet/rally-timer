<script module lang="ts">
	export type GateMoveRequest = {
		gate: { id: string; name: string | null };
		holder: string;
		/** Runs after the gate is released, to assign it here. */
		onmoved: () => void | Promise<void>;
		/** Runs when the user keeps the gate where it is. */
		oncancel: () => void;
	};
</script>

<script lang="ts">
	import { Button, Modal } from 'flowbite-svelte';

	import { kcFetch } from '$lib/api/kcFetch';
	import { t } from '$lib/stores/locale.svelte';

	let { request = $bindable() }: { request: GateMoveRequest | null } = $props();
	let moving = $state(false);
	let error = $state('');

	const name = $derived(request ? (request.gate.name ?? request.gate.id.slice(0, 8)) : '');

	function cancel() {
		const r = request;
		request = null;
		error = '';
		r?.oncancel();
	}

	async function move() {
		const r = request;
		if (!r) return;
		moving = true;
		error = '';
		try {
			// Releasing with stage_id null frees the gate from whichever event holds it.
			const res = await kcFetch(`/api/gate/${r.gate.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ stage_id: null })
			});
			if (!res.ok) throw new Error(await res.text());
			request = null;
			await r.onmoved();
		} catch (e) {
			error = t.gateMoveFailed + (e as Error).message;
		} finally {
			moving = false;
		}
	}
</script>

<Modal
	title={t.gateMoveTitle}
	bind:open={() => request !== null, (open) => !open && request && cancel()}
	size="sm"
	autoclose={false}
>
	<div class="space-y-4">
		<p class="text-gray-700 dark:text-gray-300">{t.gateMoveBody(name, request?.holder ?? '')}</p>
		{#if error}<p class="text-sm text-red-600 dark:text-red-400">{error}</p>{/if}
		<div class="flex justify-end gap-2 border-t pt-3">
			<Button color="alternative" onclick={cancel} disabled={moving}>{t.cancel}</Button>
			<Button onclick={move} disabled={moving}>{moving ? t.gateMoving : t.gateMoveConfirm}</Button>
		</div>
	</div>
</Modal>
