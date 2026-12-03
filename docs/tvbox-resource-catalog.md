# 更新 TVBox 共用源目录

映序（Windows、Android 和网页）与客厅影院（Android TV）都从同一个 Netlify 路径 `/tvbox/resources.json` 更新。目录包括点播和直播，不需要资源访问密码。更新只影响目录，不会自动切换已选配置，也不会删除播放记录。更新失败时保留旧列表。

1. 修改 [`netlify/tvbox-resources.json`](../netlify/tvbox-resources.json)。保留 `schemaVersion: 1`。每项填写 `name`、`url`；`public: true` 保证尚未更新的旧客户端也能显示。直播名称统一用 `直播 · ` 开头，前缀后的名称不可重复。更换直播源地址时保持名称不变，电视版才能保留启停和排序。点播名称不加前缀。新资源可省略 `validation`，显示为「未验证」。请勿写入账号、密码、私人令牌。
2. 双击根目录的 `更新Netlify资源配置.bat`，或运行 `node --use-system-ca tools/publish-tvbox-resources.mjs`。脚本用已登录的 Netlify CLI 只更新 `tvbox-catalog` 内这份 JSON，不重新部署全站。
3. 映序：在「设置 → TVBox 配置 → 资源配置」点「更新资源」，点播和直播均可在同一个列表中选择，选中后点「导入配置」。客厅影院：在「配置片源」进入片源列表或直播源管理，点相应的 Netlify 更新入口。

后续只修改并上传一份清单，无需重新发布安装包。目录可读取不代表第三方线路一定可用或免授权。
