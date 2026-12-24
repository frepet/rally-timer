// Every text the user can see, one file per feature with Swedish and English side
// by side. Use them through `t` from `$lib/stores/locale.svelte`.
import * as championships from './championships';
import * as christmas from './christmas';
import * as classes from './classes';
import * as common from './common';
import * as drivers from './drivers';
import * as events from './events';
import * as gates from './gates';
import * as rallyAdmin from './rallyAdmin';
import * as rallyResults from './rallyResults';
import * as rallycross from './rallycross';
import * as relay from './relay';
import * as site from './site';
import * as stages from './stages';
import * as training from './training';

export const sv = {
	...championships.sv,
	...christmas.sv,
	...classes.sv,
	...common.sv,
	...drivers.sv,
	...events.sv,
	...gates.sv,
	...rallyAdmin.sv,
	...rallyResults.sv,
	...rallycross.sv,
	...relay.sv,
	...site.sv,
	...stages.sv,
	...training.sv
};

export const en: typeof sv = {
	...championships.en,
	...christmas.en,
	...classes.en,
	...common.en,
	...drivers.en,
	...events.en,
	...gates.en,
	...rallyAdmin.en,
	...rallyResults.en,
	...rallycross.en,
	...relay.en,
	...site.en,
	...stages.en,
	...training.en
};
