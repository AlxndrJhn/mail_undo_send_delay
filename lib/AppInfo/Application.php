<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Alex
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\MailUndoSendDelay\AppInfo;

use OCA\MailUndoSendDelay\Listener\MailPageListener;
use OCA\MailUndoSendDelay\Settings\DelayForm;
use OCP\AppFramework\App;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IBootstrap;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;

class Application extends App implements IBootstrap {
	public const APP_ID = 'mail_undo_send_delay';

	public function __construct() {
		parent::__construct(self::APP_ID);
	}

	public function register(IRegistrationContext $context): void {
		$context->registerEventListener(BeforeTemplateRenderedEvent::class, MailPageListener::class);
		$context->registerDeclarativeSettings(DelayForm::class);
	}

	public function boot(IBootContext $context): void {
	}
}
