<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Alex
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\MailUndoSendDelay\Settings;

use OCA\MailUndoSendDelay\AppInfo\Application;
use OCA\MailUndoSendDelay\Service\DelayService;
use OCP\IL10N;
use OCP\Settings\DeclarativeSettingsTypes;
use OCP\Settings\IDeclarativeSettingsForm;

class DelayForm implements IDeclarativeSettingsForm {
	public function __construct(
		private IL10N $l,
	) {
	}

	public function getSchema(): array {
		return [
			'id' => Application::APP_ID,
			'priority' => 50,
			'section_type' => DeclarativeSettingsTypes::SECTION_TYPE_PERSONAL,
			'section_id' => Application::APP_ID,
			'storage_type' => DeclarativeSettingsTypes::STORAGE_TYPE_INTERNAL,
			'title' => $this->l->t('Undo sending emails'),
			'description' => $this->l->t('Reload Mail after changing this setting.'),
			'fields' => [
				[
					'id' => DelayService::KEY,
					'title' => $this->l->t('Time to undo sending an email'),
					'type' => DeclarativeSettingsTypes::RADIO,
					'default' => (string)DelayService::DEFAULT_DELAY,
					'options' => array_map(fn (int $delay): array => [
						'name' => $delay === 0
							? $this->l->t('0 seconds (send immediately, no undo)')
							: $this->l->n('%n second', '%n seconds', $delay),
						'value' => (string)$delay,
					], DelayService::DELAYS),
				],
			],
		];
	}
}
