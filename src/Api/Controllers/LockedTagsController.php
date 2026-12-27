<?php

namespace Hooey\LockedTags\Api\Controllers;

use Flarum\Http\RequestUtil;
use Flarum\Settings\SettingsRepositoryInterface;
use Flarum\Tags\Tag;
use Hooey\LockedTags\LockedTagDirectory;
use Laminas\Diactoros\Response\JsonResponse;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;

/**
 * Board directory for the sidebar: every primary tag's name, slug,
 * color, description and position, plus whether the current actor
 * may access it. Directory metadata only — never discussion titles,
 * content or counts of restricted boards. Access itself is still
 * enforced by flarum/tags permissions; this endpoint changes no
 * group_permission rows.
 */
class LockedTagsController implements RequestHandlerInterface
{
    public function __construct(private SettingsRepositoryInterface $settings)
    {
    }

    public function handle(ServerRequestInterface $request): ResponseInterface
    {
        $actor = RequestUtil::getActor($request);

        $tags = Tag::query()
            ->whereNotNull('position')
            ->whereNull('parent_id')
            ->orderBy('position')
            ->get(['id', 'name', 'slug', 'color', 'icon', 'description', 'position', 'is_restricted']);

        // Admin switch: hide locked boards from the directory
        // entirely (default: show them with a lock).
        $showLocked = (string) $this->settings->get('leungking-locked-tags.show_locked_boards', '1') !== '0';

        $data = $tags->map(function (Tag $tag) use ($actor) {
            $accessible = LockedTagDirectory::accessible(
                (bool) $tag->is_restricted,
                $actor->isAdmin(),
                $actor->hasPermission('tag'.$tag->id.'.viewForum')
            );

            return [
                'id' => $tag->id,
                'name' => $tag->name,
                'slug' => $tag->slug,
                'color' => $tag->color,
                'icon' => $tag->icon,
                'description' => $tag->description,
                'position' => $tag->position,
                'restricted' => (bool) $tag->is_restricted,
                'accessible' => $accessible,
                'lock_reason' => $accessible ? null : ($actor->isGuest() ? 'guest' : 'member'),
            ];
        })->all();

        if (!$showLocked) {
            $data = array_values(array_filter($data, fn ($b) => $b['accessible']));
        }

        return new JsonResponse(['data' => $data]);
    }
}
