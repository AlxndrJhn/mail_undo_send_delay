<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Alex
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\MailUndoSendDelay\Listener;

use OCA\MailUndoSendDelay\AppInfo\Application;
use OCA\MailUndoSendDelay\Service\DelayService;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\AppFramework\Services\IInitialState;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\IUserSession;
use OCP\Util;

/**
 * @template-implements IEventListener<BeforeTemplateRenderedEvent>
 */
class MailPageListener implements IEventListener {
	public function __construct(
		private DelayService $delayService,
		private IInitialState $initialState,
		private IUserSession $userSession,
	) {
	}

	public function handle(Event $event): void {
		if (!($event instanceof BeforeTemplateRenderedEvent) || $event->getResponse()->getApp() !== 'mail') {
			return;
		}

		$user = $this->userSession->getUser();
		if ($user === null) {
			return;
		}

		$delay = $this->delayService->getDelay($user->getUID());
		if ($delay === DelayService::MAIL_DELAY) {
			return;
		}

		$this->initialState->provideInitialState(DelayService::KEY, $delay);
		Util::addScript(Application::APP_ID, 'main');
	}
}
