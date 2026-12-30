/**
 * SPDX-FileCopyrightText: 2026 Alex
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { beforeEach, test } = require('node:test')
const vm = require('node:vm')

const script = readFileSync(join(__dirname, '../js/main.js'), 'utf8')
const NOW = 1800000000000
const OUTBOX = '/index.php/apps/mail/api/outbox'

let now, timers, bodies

/** Run the script in a fake page */
function load(delay, translations) {
	class XMLHttpRequest {
		listeners = []
		open(method, url) { Object.assign(this, { method, url }) }
		addEventListener(name, listener) { this.listeners.push(listener) }
		send(body) { bodies.push(body) }
		respond(status) {
			this.status = status
			this.listeners.forEach((listener) => listener())
		}
	}
	const window = {
		setTimeout: (handler, timeout, ...args) => timers.push({ handler, timeout, args }),
		_oc_l10n_registry_translations: translations,
	}
	const input = delay === undefined ? null : { value: btoa(JSON.stringify(delay)) }
	vm.runInNewContext(script, {
		window,
		XMLHttpRequest,
		document: {
			getElementById: () => input,
			createElement: () => ({}),
			head: { append() {} },
		},
		Date: { now: () => now },
		console: { warn() {} },
		atob,
		queueMicrotask,
	})
	return { window, XMLHttpRequest }
}

function request({ XMLHttpRequest }, body, { method = 'POST', url = OUTBOX + '/from-draft/7', status = 201 } = {}) {
	const xhr = new XMLHttpRequest()
	xhr.open(method, url)
	xhr.send(typeof body === 'object' && body !== null ? JSON.stringify(body) : body)
	xhr.respond(status)
	const sent = bodies.at(-1)
	try {
		return JSON.parse(sent)
	} catch {
		return sent
	}
}

function timeouts(page, ...delays) {
	timers = []
	delays.forEach((delay) => page.window.setTimeout(() => {}, delay))
	return timers.map((timer) => timer.timeout)
}

beforeEach(() => {
	now = NOW
	timers = []
	bodies = []
})

const inSeconds = (seconds) => NOW / 1000 + seconds

test('sends immediately and closes the toast at once without a delay', async () => {
	const page = load(0)
	assert.equal(request(page, { sendAt: inSeconds(10) }).sendAt, inSeconds(10))
	let closed = false
	page.window.setTimeout(() => { closed = true }, 10000)
	await null
	assert.equal(closed, true)
	assert.deepEqual(timeouts(page, 10000, 10000), [0, 10000])
})

test('extends sendAt and exactly the two timers of a message', () => {
	const page = load(15)
	const sent = request(page, { subject: 'Hi', sendAt: inSeconds(10) })
	assert.deepEqual(sent, { subject: 'Hi', sendAt: inSeconds(15) })
	assert.deepEqual(timeouts(page, 50, 10000, 10000, 10000), [50, 15000, 15000, 10000])
})

for (const [name, options] of [
	['new outbox message', { url: OUTBOX }],
	['edited outbox message', { method: 'put', url: OUTBOX + '/7' }],
	['url with a query', { url: OUTBOX + '?a=1' }],
]) {
	test(`handles a ${name}`, () => {
		const page = load(30)
		assert.equal(request(page, { sendAt: inSeconds(10) }, options).sendAt, inSeconds(30))
		assert.deepEqual(timeouts(page, 10000, 10000), [30000, 30000])
	})
}

test('handles a fractional sendAt and one that is late because saving the draft was slow', () => {
	const page = load(20)
	assert.equal(request(page, { sendAt: inSeconds(10.4) }).sendAt, inSeconds(20))
	assert.equal(request(page, { sendAt: inSeconds(-5) }).sendAt, inSeconds(20))
})

for (const [name, body, options] of [
	['a scheduled message', { sendAt: inSeconds(3600) }],
	['a stopped message', { sendAt: null }],
	['a message without sendAt', { subject: 'Hi' }],
	['another request of Mail', { sendAt: inSeconds(10) }, { url: '/apps/mail/api/drafts/7' }],
	['an empty body', undefined],
	['invalid JSON', '{'],
]) {
	test(`leaves ${name} alone`, () => {
		const page = load(15)
		assert.deepEqual(request(page, body, options), body)
		assert.deepEqual(timeouts(page, 10000, 10000), [10000, 10000])
	})
}

test('keeps the timers if saving the message failed', () => {
	const page = load(15)
	request(page, { sendAt: inSeconds(10) }, { status: 500 })
	assert.deepEqual(timeouts(page, 10000, 10000), [10000, 10000])
})

test('keeps timers that start much later', () => {
	const page = load(15)
	request(page, { sendAt: inSeconds(10) })
	now += 5001
	assert.deepEqual(timeouts(page, 10000), [10000])
})

test('passes handler, arguments and return value of timers through', () => {
	const page = load(15)
	const handler = () => {}
	assert.equal(page.window.setTimeout(handler, 1, 'a', 'b'), 1)
	assert.deepEqual(timers[0], { handler, timeout: 1, args: ['a', 'b'] })
})

test('shows the delay in translated and untranslated toasts', () => {
	const key = '_Message will be sent in %n second_::_Message will be sent in %n seconds_'
	const german = load(20, { mail: { other: 'x', [key]: ['in %n Sekunde', 'in %n Sekunden'] } })
	request(german, { sendAt: inSeconds(10) })
	assert.equal(german.window._oc_l10n_registry_translations.mail[key][1], 'in 20 Sekunden')
	assert.equal(german.window._oc_l10n_registry_translations.mail.other, 'x')

	const english = load(20)
	request(english, { sendAt: inSeconds(10) })
	assert.deepEqual({ ...english.window._oc_l10n_registry_translations.mail }, {
		'Message will be sent in %n seconds': 'Message will be sent in 20 seconds',
	})
})

for (const delay of [undefined, 10, -5]) {
	test(`does nothing with a delay of ${delay}`, () => {
		const page = load(delay)
		assert.equal(request(page, { sendAt: inSeconds(10) }).sendAt, inSeconds(10))
		assert.deepEqual(timeouts(page, 10000), [10000])
	})
}
