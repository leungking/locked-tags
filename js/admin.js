(function () {
  // Plain-JS admin settings (no build step): core registry API.
  var app = flarum.reg.get('core', 'admin/app');

  app.initializers.add('leungking-locked-tags-admin', function () {
    app.registry
      .for('leungking-locked-tags')
      .registerSetting({
        setting: 'leungking-locked-tags.show_locked_boards',
        type: 'bool',
        label: '显示带锁版块',
        help: '侧边栏和版块目录里显示无权访问的版块（带锁图标，只显示名称等目录信息，内容仍隐藏）。关掉则完全不显示。',
      })
      .registerSetting({
        setting: 'leungking-locked-tags.suppress_event_posts',
        type: 'bool',
        label: '隐藏系统事件帖',
        help: '自动删除置顶、改名、移动版块等系统事件帖，帖子里只留内容帖。关掉后新事件帖会正常显示（已删除的不恢复）。',
      })
      .registerSetting({
        setting: 'leungking-locked-tags.infinite_scroll',
        type: 'bool',
        label: '无限滚动',
        help: '讨论列表滚到底部自动加载下一页，不用点「加载更多」。',
      })
      .registerSetting({
        setting: 'leungking-locked-tags.back_to_top',
        type: 'bool',
        label: '回到顶部按钮',
        help: '页面右下角的圆形回到顶部按钮。',
      })
      .registerSetting({
        setting: 'leungking-locked-tags.vr_archive_require_login',
        type: 'bool',
        label: 'VR存档需要登录',
        help: '开启：VR存档链接 只有登录论坛用户能看，游客跳登录。关闭：游客也能直接看。只影响这个VR链接，不影响论坛版块和其它页面。',
      });
  });
})();

module.exports = {};
