<script lang="ts">
	import SavedNumberField from '$lib/components/SavedNumberField.svelte';
	import { SECOND_MS, secondsToMs } from '$lib/domain/common/duration';
	import { t } from '$lib/stores/locale.svelte';

	/** How soon after a pass the same car can pass again; anything sooner is a double read. */
	let {
		id,
		cooldownMs,
		disabled = false,
		onsave
	}: {
		id: string;
		cooldownMs: number;
		disabled?: boolean;
		onsave: (cooldownMs: number) => Promise<unknown>;
	} = $props();
</script>

<SavedNumberField
	{id}
	label={t.gateCooldownLabel}
	value={cooldownMs / SECOND_MS}
	step={0.1}
	{disabled}
	onsave={(seconds) => onsave(secondsToMs(seconds))}
/>
