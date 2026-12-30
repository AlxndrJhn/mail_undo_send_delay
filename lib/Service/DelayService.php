<?php

declare(strict_types=1);

/**
 * SPDX-FileCopyrightText: 2026 Alex
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\MailUndoSendDelay\Service;

use OCA\MailUndoSendDelay\AppInfo\Application;
use OCP\Config\IUserConfig;

class DelayService {
	public const KEY = 'delay';
	/** Delay of Mail itself in seconds */
	public const MAIL_DELAY = 10;
	public const DEFAULT_DELAY = 15;
	public const DELAYS = [0, 10, 15, 20, 30];

	public function __construct(
		private IUserConfig $userConfig,
	) {
	}

	/**
	 * @return int The delay in seconds that the user has chosen
	 */
	public function getDelay(string $userId): int {
		$value = $this->userConfig->getValueString($userId, Application::APP_ID, self::KEY);
		// Compare strings, as an empty or broken value must not become 0
		return in_array($value, array_map(strval(...), self::DELAYS), true) ? (int)$value : self::DEFAULT_DELAY;
	}
}
