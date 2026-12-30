/**
 * SPDX-FileCopyrightText: 2026 Alex
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/*
 * Mail has no setting or hook for the undo delay. When a message is sent, Mail
 *  1. saves it in the outbox with `sendAt` set to 10 seconds from now
 *  2. starts two timers of 10 seconds: one closes the undo toast, one sends the message
 *
 * This script moves `sendAt`, so that the background job of the server does not
 * send the message early, and then extends those two timers. The timers are only
 * touched after `sendAt` was moved. If Mail changes how it sends, nothing
 * matches and the normal delay applies.
 *
 * Without a delay `sendAt` is kept, so that the background job does not send the
 * message at the same time as Mail.
 */
(function() {
	'use strict'

	const MAIL_DELAY = 10000
	/** How long after saving the message Mail may take to start its timers */
	const TIMER_WINDOW = 5000
	const TIMERS_PER_MESSAGE = 2
	const OUTBOX_URL = /\/apps\/mail\/api\/outbox(\/from-draft)?(\/\d+)?$/
	const TOAST_SINGULAR = 'Message will be sent in %n second'
	const TOAST_PLURAL = 'Message will be sent in %n seconds'

	const input = document.getElementById('initial-state-mail_undo_send_delay-delay')
	const delay = input ? JSON.parse(atob(input.value)) * 1000 : MAIL_DELAY
	if (!(delay >= 0) || delay === MAIL_DELAY) {
		return
	}

	if (delay === 0) {
		// Older versions of Mail fade the toast out, only undo toasts for sending exist there
		const style = document.createElement('style')
		style.textContent = '.toast-undo { display: none !important; }'
		document.head.append(style)
	}

	let timersLeft = 0
	let timersUntil = 0

	/**
	 * Move `sendAt` of a message that is about to be sent
	 *
	 * @param {string} body JSON body of the request
	 * @return {string|null} The body to send or null if the message is not about to be sent
	 */
	function moveSendAt(body) {
		const message = JSON.parse(body)
		const now = Date.now()
		const sendAt = message?.sendAt * 1000
		// Messages that are scheduled for later or were stopped keep their value
		if (!message?.sendAt || sendAt < now - 60000 || sendAt > now + MAIL_DELAY + 1000) {
			return null
		}
		if (delay === 0) {
			return body
		}
		message.sendAt = Math.floor((now + delay) / 1000)
		return JSON.stringify(message)
	}

	/**
	 * Newer versions of Mail show the delay in the toast
	 */
	function adjustToastText() {
		const registry = window._oc_l10n_registry_translations ??= {}
		const key = `_${TOAST_SINGULAR}_::_${TOAST_PLURAL}_`
		const setNumber = (text) => text.replace('%n', String(delay / 1000))
		// Without a translation, as in English, the plural text itself is looked up.
		// Adding plural forms would fail, as there is no function to choose one.
		const adjusted = { ...registry.mail, [TOAST_PLURAL]: setNumber(TOAST_PLURAL) }
		if (Array.isArray(adjusted[key])) {
			adjusted[key] = adjusted[key].map(setNumber)
		}
		registry.mail = adjusted
	}

	const originalOpen = XMLHttpRequest.prototype.open
	const originalSend = XMLHttpRequest.prototype.send
	const outboxRequests = new WeakSet()

	XMLHttpRequest.prototype.open = function(method, url, ...args) {
		const path = String(url).split(/[?#]/)[0]
		if (/^(post|put)$/i.test(method) && OUTBOX_URL.test(path)) {
			outboxRequests.add(this)
		} else {
			outboxRequests.delete(this)
		}
		return originalOpen.call(this, method, url, ...args)
	}

	XMLHttpRequest.prototype.send = function(body) {
		if (outboxRequests.has(this) && typeof body === 'string') {
			try {
				const moved = moveSendAt(body)
				if (moved !== null) {
					body = moved
					this.addEventListener('load', () => {
						if (this.status >= 200 && this.status < 300) {
							adjustToastText()
							timersLeft = TIMERS_PER_MESSAGE
							timersUntil = Date.now() + TIMER_WINDOW
						}
					}, { once: true })
				}
			} catch (error) {
				console.warn('mail_undo_send_delay: could not change the undo delay', error)
			}
		}
		return originalSend.call(this, body)
	}

	const originalSetTimeout = window.setTimeout
	window.setTimeout = function(handler, timeout, ...args) {
		if (timeout === MAIL_DELAY && timersLeft > 0 && Date.now() <= timersUntil) {
			timersLeft--
			timeout = delay
			// The first timer closes the toast. Do it before the browser paints it.
			if (delay === 0 && timersLeft === TIMERS_PER_MESSAGE - 1) {
				queueMicrotask(() => handler(...args))
				return originalSetTimeout.call(window, () => {}, 0)
			}
		}
		return originalSetTimeout.call(window, handler, timeout, ...args)
	}
})()
