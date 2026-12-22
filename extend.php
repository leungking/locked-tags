<?php

use Flarum\Extend;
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
    // created. They never raise Post\Event\Posted (CommentPost-only),
    // so hook the Eloquent model events, which see every type.
    // Model deletion fires the core Deleted event, so discussion
    // metadata (comment count, last post) is recalculated by core.
    // Comment posts are never touched.
    // Wildcards: Eloquent events are named after the concrete
    // event-post subclass, so exact Post::class listeners miss them.
    (new Extend\Event())
        ->listen('eloquent.created: *', SuppressEventPosts::class)
        ->listen('eloquent.updated: *', SuppressEventPosts::class),
];
