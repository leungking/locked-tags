<?php

require __DIR__.'/../src/LockedTagDirectory.php';

use Hooey\LockedTags\LockedTagDirectory;

$fail = 0;
function check(string $name, bool $actual, bool $expected): void
{
    global $fail;
    if ($actual !== $expected) {
        echo "FAIL $name\n";
        $fail++;
    } else {
        echo "ok $name\n";
    }
}

// Public board: accessible to everyone.
check('public guest', LockedTagDirectory::accessible(false, false, false), true);
// Restricted: guest / plain member without permission -> locked.
check('restricted guest', LockedTagDirectory::accessible(true, false, false), false);
// Restricted: member with viewForum -> accessible.
check('restricted permitted', LockedTagDirectory::accessible(true, false, true), true);
// Restricted: admin bypass.
check('restricted admin', LockedTagDirectory::accessible(true, true, false), true);

// Event post types.
check('comment kept', LockedTagDirectory::isEventPostType('comment'), false);
check('stickied suppressed', LockedTagDirectory::isEventPostType('discussionStickied'), true);
check('renamed suppressed', LockedTagDirectory::isEventPostType('discussionRenamed'), true);
check('tagged suppressed', LockedTagDirectory::isEventPostType('discussionTagged'), true);

exit($fail ? 1 : 0);
