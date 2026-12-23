# 在 MyBlog 发布失控法师

游戏由 ytzuo/CrazyMage 的 GitHub Release 提供。博客保留原有的 Caddy 和 SCP 配置。
部署先运行 pnpm run quality，再将游戏安装到 dist/games/mage，最后才上传整个 dist。
博客页面位于 /games/ 和 /en/games/，共享同一份中文游戏。

## 选择版本

在 Mage 的 Release 已发布且包含 unstable-mage-web.zip 后，在博客根目录用已登录的 gh 和 Python 3.9+ 执行下列命令。将 TAG 换成已发布的标签（包括对应的 main-build-编号 预发布版本）。

```sh
python3 scripts/mage-web.py pin TAG
pnpm run quality
python3 scripts/mage-web.py install
pnpm run preview
```

检查 src/mage-release.json 中的标签和 SHA-256，与受信任的 Mage 构建日志核对。发布博客时将该文件一起提交。回滚可还原该文件的历史版本。初始两个字段均为空，生产构建只展示介绍和仓库入口。不要用空配置覆盖已上线的版本，除非确实准备下架游戏。

对于私有 Mage 仓库，需在 MyBlog 的 Actions Secrets 中设置 MAGE_READ_TOKEN，范围仅需目标仓库 Contents 只读。公开仓库默认使用工作流自带的令牌。无需复制服务器 SSH 私钥。

## 不发 Release 的本地预览

在 Mage 根目录执行 npm run build 和 python3 tools/package-web.py，再在博客根目录执行以下命令。

```sh
MAGE_LOCAL=1 pnpm run quality
python3 scripts/mage-web.py install --local ../Mage/unstable-mage-web.zip
pnpm run preview
```

每次安装前重新构建博客，避免混入上次的资源。使用生产预览打开 /games/，验证三本图鉴、全屏、暂停、声音、返回和触屏操作。Astro 开发服务器不提供 dist 中的游戏。
