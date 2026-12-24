/**
 * Browser checks: clicks through every page the way a race organiser
 * does, against the real server. Called from run.mjs once the
 * server is up. Covers the wiring between components, which neither the unit
 * tests nor the API checks can see; the numbers themselves are checked there.
 *
 * Uses the installed Chrome, or the browser at CHROME_PATH.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright-core';

const STEP_TIMEOUT_MS = 10_000;
/** For opening a page, which loads all its code and data. */
const LOAD_TIMEOUT_MS = 60_000;
/** Long enough for a page to show an answer it has received. */
const RENDER_MS = 200;

export async function verifyUi({ base, request, get }) {
	const executablePath = process.env.CHROME_PATH;
	const browser = await chromium.launch(
		executablePath ? { executablePath } : { channel: 'chrome' }
	);
	const run = randomUUID().slice(0, 6);
	const gate = { id: randomUUID(), name: `UI gate ${run}` };
	const driver = { name: `UI driver ${run}`, tag: `UI-${run}` };
	const className = `UI class ${run}`;
	const pageErrors = [];

	const context = await browser.newContext({ locale: 'en-GB' });
	context.setDefaultTimeout(STEP_TIMEOUT_MS);
	await context.addInitScript(() => localStorage.setItem('rally:locale', 'en'));
	const page = await context.newPage();
	page.on('pageerror', (error) => pageErrors.push(error.stack ?? error.message));
	/** What an alert says is a failed action; every question is answered with yes. */
	page.on('dialog', (dialog) => {
		if (dialog.type() === 'alert') pageErrors.push(`alert: ${dialog.message()}`);
		return dialog.accept();
	});

	const button = (name, scope = page) => scope.getByRole('button', { name, exact: true });
	const dialog = page.locator('dialog[open]');
	const row = (text) => page.getByRole('row').filter({ hasText: text });
	const visible = (locator) => locator.first().waitFor();
	const gone = (locator) => locator.first().waitFor({ state: 'hidden' });

	/** The log-out button only shows once the page has come alive. */
	async function open(path) {
		await page.goto(base + path, { timeout: LOAD_TIMEOUT_MS });
		await button('Log out').first().waitFor({ timeout: LOAD_TIMEOUT_MS });
	}

	async function check(label, steps) {
		try {
			await steps();
			assert.deepEqual(pageErrors, [], 'errors in the browser');
		} catch (error) {
			const seen = await page
				.locator('body')
				.innerText()
				.catch(() => '');
			throw new Error(`UI: ${label}\nPage ${page.url()}:\n${seen.slice(0, 3000)}`, {
				cause: error
			});
		}
		console.log(`PASS UI: ${label}`);
	}

	const pass = (timestamp_ms = Date.now()) =>
		request('POST', '/api/gate-event', { gate_id: gate.id, timestamp_ms, tag: driver.tag }, 201);

	/** Types without leaving the field, so nothing is saved, and lets a pass refresh the page. */
	async function keepsWhatIsTyped(field, text) {
		await field.fill(text);
		const refreshed = page.waitForResponse((response) => response.url().includes('/api/relay?'));
		await pass();
		await (await refreshed).finished();
		await page.waitForTimeout(RENDER_MS);
		assert.equal(await field.inputValue(), text);
	}

	/** Creates an event through the form and leaves the browser on its admin page. */
	async function createEvent(type) {
		await open('/events');
		await page.getByLabel('Event name').fill(`UI ${type} ${run}`);
		await page.getByLabel('Type').selectOption(type);
		await button('Create event').click();
		await page.waitForURL('**/manage');
		await visible(page.getByRole('heading', { name: `UI ${type} ${run}` }));
	}

	/** Makes the driver take part, or no longer if they already do. */
	async function toggleDriver() {
		await button('Active drivers').click();
		await dialog.getByPlaceholder('Search drivers...').fill(driver.name);
		await dialog.getByText(driver.name).waitFor();
		await Promise.all([
			page.waitForResponse((response) => /participants\/\d+/.test(response.url()) && response.ok()),
			dialog.locator('li label').click()
		]);
		await page.keyboard.press('Escape');
		await gone(dialog);
	}

	/** Takes the gate from wherever it is in use. */
	async function pickGate(label) {
		const select = page.getByLabel(label, { exact: true });
		const option = select.locator(`option[value="${gate.id}"]`);
		await option.waitFor({ state: 'attached' });
		const inUse = (await option.innerText()).trim() !== gate.name;
		await select.selectOption(gate.id);
		if (inUse) {
			await button('Move here', dialog).click();
			await gone(dialog);
		}
	}

	try {
		await check('site title, theme and dark mode', async () => {
			await open('/about');
			const title = (await page.locator('.site-title').innerText()).trim();
			await button('Edit title').click();
			await page.getByRole('textbox', { name: 'Edit title' }).fill(`UI ${run}`);
			await button('Save').click();
			await visible(page.locator('.site-title', { hasText: `UI ${run}` }));
			await request('PUT', '/api/page/title', { content: title });

			await button('Turn on Christmas theme').click();
			await visible(page.locator('html[data-theme=christmas]'));
			await button('Turn off Christmas theme').click();
			await visible(page.locator('html[data-theme=default]'));

			await button('Toggle dark mode').click();
			await visible(page.locator('html.dark'));
			await button('Toggle dark mode').click();
			await visible(page.locator('html:not(.dark)'));
		});

		await check('text page is edited as markdown', async () => {
			await open('/about');
			await button('Edit').click();
			await page.getByRole('textbox', { name: 'Edit' }).fill(`## About ${run}`);
			await button('Save').click();
			await visible(page.getByRole('heading', { name: `About ${run}` }));
			await open('/rules');
			await visible(page.locator('.panel'));
		});

		await check('gate is accepted, renamed and seen passing', async () => {
			await request('POST', '/api/gate', { id: gate.id, name: 'new', public_key: 'key' }, 201);
			await open('/gates');
			await button('Accept', row(gate.id)).click();
			await button('Actions', row(gate.id)).click();
			await page.getByRole('menuitem', { name: 'Rename' }).click();
			await dialog.getByRole('textbox', { name: 'Name' }).fill(gate.name);
			await button('Save', dialog).click();
			await visible(row(gate.id).filter({ hasText: gate.name }));
			await pass();
			await visible(page.getByText(driver.tag));
		});

		await check('class is added and given a priority', async () => {
			await open('/classes');
			await page.getByRole('textbox', { name: 'Class name' }).fill(className);
			await button('Add').click();
			await button('Edit', row(className)).click();
			await page.getByRole('spinbutton', { name: 'Start priority' }).fill('7');
			await button('Save').click();
			await visible(row(className).filter({ hasText: '7' }));

			// An emptied priority stays what it was.
			await button('Edit', row(className)).click();
			await page.getByRole('spinbutton', { name: 'Start priority' }).fill('');
			await button('Save').click();
			await visible(row(className).filter({ hasText: '7' }));
		});

		await check('driver is added with a tag captured at a gate', async () => {
			await open('/drivers');
			await page.getByLabel('Name', { exact: true }).fill(driver.name);
			await page.locator('#newClass').selectOption({ label: className });
			const captureGate = page.locator('#gateSelect');
			const option = captureGate.locator('option', { hasText: gate.name });
			await option.waitFor({ state: 'attached' });
			await captureGate.selectOption(await option.getAttribute('value'));
			await Promise.all([
				page.waitForResponse((response) => response.url().endsWith('/gate-events/stream')),
				page.getByRole('checkbox', { name: 'Gate capture' }).check({ force: true })
			]);
			await pass();
			await visible(page.getByText('Last captured:'));
			await button('Add').click();
			await page.getByRole('tab', { name: className }).click();
			await visible(row(driver.name).filter({ hasText: driver.tag }));

			await button('Edit', row(driver.name)).click();
			const keepTimes = page.getByRole('checkbox', { name: 'Keep the times' });
			await gone(keepTimes);
			await page.getByRole('textbox', { name: 'RFID tag' }).last().fill('another tag');
			await visible(keepTimes);
			await page.keyboard.press('Escape');
			await visible(row(driver.name).filter({ hasText: driver.tag }));
		});

		await check('rally stage is set up and started', async () => {
			await createEvent('rally');
			await toggleDriver();
			await page.getByRole('textbox', { name: 'Stage name' }).fill('UI stage');
			await button('Add stage').click();
			await visible(page.getByRole('heading', { name: 'UI stage' }));
			await pickGate('Gate');
			await button('Assign').click();
			await page.getByRole('link', { name: 'Start', exact: true }).click();
			await visible(page.getByRole('heading', { name: 'UI stage' }));
			await button('Start').click();
			await visible(page.getByText('Active class:'));
			await visible(page.locator('p.display', { hasText: driver.name }));
			await button('Stop').click();
			await gone(page.getByText('Active class:'));
		});

		await check('rally stage events are corrected', async () => {
			const eventId = (await get('/api/events')).events.find(
				(e) => e.name === `UI rally ${run}`
			).id;
			const [stage] = await get(`/api/stage?event_id=${eventId}`);
			await pass();
			await open(`/stages/${stage.id}/events`);
			await visible(row(driver.tag));
			await button('Edit', row(driver.tag)).click();
			await page.getByLabel('Timestamp (local)').fill('2020-01-02T03:04:05.678');
			await button('Save').click();
			await visible(row('2020-01-02 03:04:05.678'));
			await button('Delete', row(driver.tag)).click();
			await visible(page.getByText('No events yet.'));
			await button('Disconnect gate').click();
			await visible(page.getByText('No gate assigned.'));

			await open(`/events/${eventId}/manage`);
			await button('Close stage').click();
			await visible(page.getByText('Finished', { exact: true }));
			await gone(button('Close stage'));
		});

		await check('rallycross heat is created, started and closed', async () => {
			await createEvent('rallycross');
			await toggleDriver();
			await pickGate('Finish line gate');

			// Steps taken while the first one is being saved count too.
			const maxPerHeat = page.locator('#rallycross-max-per-heat');
			const before = Number(await maxPerHeat.inputValue());
			await page.route('**/api/rallycross?*', async (route) => {
				await page.waitForTimeout(RENDER_MS);
				await route.continue();
			});
			for (let step = 0; step < 3; step++) await maxPerHeat.press('ArrowUp');
			await visible(page.getByText(`max ${before + 3})`));
			assert.equal(Number(await maxPerHeat.inputValue()), before + 3);
			await page.unroute('**/api/rallycross?*');

			// Someone who leaves the event is no longer selected for the heat.
			await page.getByText(`· 0 heats`).click();
			await toggleDriver();
			await visible(button('Create heat (0 drivers)'));
			await toggleDriver();
			await button('Create heat (1 driver)').click();
			await button('Start heat').click();
			await visible(page.getByText('Required:'));

			// The gate can't be changed during a heat: that is said, and the choice goes back.
			const gateSelect = page.getByLabel('Finish line gate');
			await gateSelect.selectOption('');
			await visible(page.locator('#rallycross-gate:enabled'));
			assert.equal(await gateSelect.inputValue(), gate.id);
			assert.match(pageErrors.pop() ?? '', /^alert: Could not save:/);

			await pass();
			await visible(row(driver.name).filter({ hasText: '1/3' }));
			await button('Close heat').click();
			await button('Close heat', dialog).click();
			await gone(dialog);
			await page.getByRole('link', { name: 'Events', exact: true }).last().click();
			await visible(page.getByRole('heading', { name: 'Heat 1' }));
		});

		await check('relay is set up, started and ended', async () => {
			await createEvent('relay');
			await toggleDriver();
			await button('Add team').click();
			await visible(page.getByText('No drivers in this team yet.'));
			await page.getByLabel('Add to team…').selectOption({ index: 1 });
			await pickGate('Finish line gate');
			await keepsWhatIsTyped(page.locator('#relay-laps'), '77');
			await keepsWhatIsTyped(page.getByLabel('Team name'), 'Typed team');
			await button('Start race').click();
			await visible(page.getByText(/^Started /));
			await button('End race').click();
			await button('End race', dialog).click();
			await visible(button('Resume race'));
		});

		await check('training shows a lap', async () => {
			await createEvent('training');
			await pickGate('Gate');
			await visible(page.getByText(/^Current session started/));
			const outLap = Date.now();
			await pass(outLap);
			await pass(outLap + 30_000);
			await visible(row(driver.name).filter({ hasText: '0:30.00' }));
		});

		await check('championship is created, renamed and starred', async () => {
			await open('/championships');
			await button('New championship').or(button('Create your first championship')).click();
			await dialog.getByRole('textbox').fill(`UI champ ${run}`);
			await button('Create', dialog).click();
			await gone(dialog);
			const picker = page.getByRole('combobox', { name: 'Championships' });
			await picker.selectOption({ label: `UI champ ${run}` });
			await button('Rename championship').click();
			await dialog.getByRole('textbox').fill(`UI cup ${run}`);
			await button('Save', dialog).click();
			await picker.locator('option', { hasText: `UI cup ${run}` }).waitFor({ state: 'attached' });
			await button('Set as default championship').click();
			await button('Remove as default championship').click();
			await visible(button('Set as default championship'));
		});

		await check('event is submitted and its saved results are read', async () => {
			const name = `UI training ${run}`;
			const { events } = await get('/api/events');
			await open(`/events/${events.find((event) => event.name === name).id}/manage`);
			await page.getByLabel('Gate', { exact: true }).selectOption('');
			await button('Submit training to championship').click();
			await dialog.getByText(`UI cup ${run}`).click();
			await button('Send', dialog).click();
			await visible(dialog.getByText('Training submitted!'));
			await button('Close', dialog).last().click();
			await gone(page.getByLabel('Gate', { exact: true }));
			await open('/championships');
			const picker = page.getByRole('combobox', { name: 'Championships' });
			await picker.selectOption({ label: `UI cup ${run}` });
			await page.getByRole('link', { name }).click();
			await visible(page.getByRole('heading', { name }));
			await visible(row(driver.name).filter({ hasText: '0:30.00' }));
		});

		await check('championship is deleted', async () => {
			await open('/championships');
			const picker = page.getByRole('combobox', { name: 'Championships' });
			await picker.selectOption({ label: `UI cup ${run}` });
			await button('Delete championship').click();
			await picker.locator('option', { hasText: `UI cup ${run}` }).waitFor({ state: 'detached' });
		});

		await check('results open for every event, also on the start page', async () => {
			for (const event of (await get('/api/events')).events) {
				await open(`/events/${event.id}`);
				await visible(page.locator('.event-title', { hasText: event.name }));
			}
			await open('/');
			await visible(page.locator('.event-title'));
		});
	} finally {
		await browser.close();
	}
}
