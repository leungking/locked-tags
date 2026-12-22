<?php

namespace Hooey\LockedTags;

/**
 * Pure access decision for the board directory, kept separate so it
 * can be unit-tested without a Flarum install.
 */
class LockedTagDirectory
{
    public static function accessible(bool $isRestricted, bool $isAdmin, bool $hasViewPermission): bool
    {
        if (!$isRestricted) {
            return true;
        }

        return $isAdmin || $hasViewPermission;
    }

    public static function isEventPostType(string $type): bool
    {
        return $type !== 'comment';
    }
}
