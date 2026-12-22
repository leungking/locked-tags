<?php

namespace Hooey\LockedTags\Listeners;

use Flarum\Post\Event\Posted;
use Hooey\LockedTags\LockedTagDirectory;

/**
 * Deletes discussion event posts (discussionStickied,
 * discussionRenamed, discussionTagged, discussionLocked, ...) right
 * after they are posted, so threads show content posts only.
 *
 * Deletion goes through the Post model, which fires the core
 * Deleted event; core's DiscussionMetadataUpdater then recalculates
 * comment count / participant count / last post. Comment posts are
 * never touched. A CSS rule additionally hides any event post that
 * somehow survives (e.g. merged updates), as a display fallback.
 */
class SuppressEventPosts
{
    public function handle(Posted $event): void
    {
        $post = $event->post;

        if (LockedTagDirectory::isEventPostType((string) $post->type)) {
            $post->delete();
        }
    }
}
