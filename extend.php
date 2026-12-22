<?php

use Flarum\Extend;
use Flarum\Post\Event\Posted;
use Hooey\LockedTags\Api\Controllers\LockedTagsController;
use Hooey\LockedTags\Listeners\SuppressEventPosts;

return [
    (new Extend\Frontend('forum'))
        ->js(__DIR__.'/js/dist/forum.js')
        ->css(__DIR__.'/less/forum.less'),

    new Extend\Locales(__DIR__.'/locale'),

    (new Extend\Routes('api'))
        ->get('/hooey/locked-tags', 'hooey.locked-tags', LockedTagsController::class),

    // Discussion event posts (stickied / renamed / tagged / locked ...)
    // are noise for this community: delete them as soon as they are
    // posted. Model deletion fires the core Deleted event, so
    // discussion metadata (comment count, last post) is recalculated
    // by core. Comment posts are never touched.
    (new Extend\Event())
        ->listen(Posted::class, SuppressEventPosts::class),
];
