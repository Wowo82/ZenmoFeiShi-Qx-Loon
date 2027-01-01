# ZenmoFeiShi/Qx → Loon 转换版（非官方）

> **上游仓库**：[ZenmoFeiShi/Qx](https://github.com/ZenmoFeiShi/Qx)（作者 [@ZenmoFeiShi](https://github.com/ZenmoFeiShi)）
> **基准版本**：上游 `main` 分支 commit [`14d1aa6`](https://github.com/ZenmoFeiShi/Qx/commit/14d1aa674e78486cc9b52b396559ac6d39ca116a)（2027-01-01 同步）
> **性质**：本仓库是上游仓库的**第三方 Quantumult X → Loon 转换版，非上游作者官方发布**，与上游作者无隶属关系。
> **版权**：规则与脚本的原始版权归上游作者及原脚本作者（怎么肥事、app2smile、可莉、TG@ZenmoFiShi 等，详见上游 README）所有；上游仓库未附带 LICENSE 文件，本仓库仅做格式转换，仅供学习与个人使用，请勿用于商业用途。

---

## 这是什么

把上游仓库 **全部** 内容转换为 Loon 可直接使用的格式：

- 上游 **57 个 `.snippet`**（29 个顶层 + 28 个 `docs/qx/`）→ `plugins/` 下 `63 个 .plugin`
- 上游 **47 个 `.js`** → `scripts/` 下 47 个已注入 QX→Loon 兼容层的脚本
- 其中 26 个插件带定时任务；`TaskHotBiliVideo.js` 上游没有 `.snippet`，已单独补成 `TaskHotBiliVideo.plugin`
- `plugins/` 中的 `script-path` 指向本仓库 `scripts/` 的 raw 地址，**可直接在线导入**；`ZenmoFeiShi-Qx-Loon.zip` 为离线包（本地脚本引用）

> **自动同步**：仓库内置 GitHub Actions 定时任务（每天北京时间 09:00 左右），会检查上游 `https://github.com/ZenmoFeiShi/Qx` 的最新 commit 并自动重新转换、更新 `plugins/`、`scripts/`、README 与离线 zip，同时创建新的 Release。也可在 Actions 页手动触发 `Sync upstream`。

---

## 安装

### 方式 A：在线导入（推荐）

打开 **Loon → 配置 → 插件 → 右上角 `+` → 输入插件地址**，粘贴下表「导入地址」列的 raw 链接即可；用到的脚本会自动从本仓库 `scripts/` 加载，无需手动放文件（设备需能访问 `raw.githubusercontent.com`）。

| 插件 | 说明 | 内容 | 导入地址（复制到 Loon） |
|---|---|---|---|
| [alittle.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/alittle.plugin) | 一点点奶茶签到 | 脚本1 / 定时 | [`alittle.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/alittle.plugin) |
| [baidi.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/baidi.plugin) | 白帝订奶签到 | 脚本1 / 定时 | [`baidi.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/baidi.plugin) |
| [bili_view_ad_rewrite.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/bili_view_ad_rewrite.plugin) | B站gRPC数据包净化 | 重写5 / 脚本5 | [`bili_view_ad_rewrite.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/bili_view_ad_rewrite.plugin) |
| [bpzj.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/bpzj.plugin) | 表盘专辑 解锁会员 | 脚本1 | [`bpzj.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/bpzj.plugin) |
| [calshot.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/calshot.plugin) | CalShot 每日打卡 | 脚本1 / 定时 | [`calshot.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/calshot.plugin) |
| [chenguang.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/chenguang.plugin) | 晨光牛奶签到 | 脚本3 / 定时 | [`chenguang.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/chenguang.plugin) |
| [cmcc-ad-clean.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/cmcc-ad-clean.plugin) | 中国移动 App 净化 | 重写3 / 脚本1 | [`cmcc-ad-clean.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/cmcc-ad-clean.plugin) |
| [cmcc-sign.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/cmcc-sign.plugin) | 中国移动签到 | 脚本6 / 定时 | [`cmcc-sign.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/cmcc-sign.plugin) |
| [Cwkj.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Cwkj.plugin) | 畅玩空间 | 重写2 | [`Cwkj.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Cwkj.plugin) |
| [Didichuxing.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Didichuxing.plugin) | 滴滴出行 | 规则16 / 重写24 | [`Didichuxing.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Didichuxing.plugin) |
| [guoquan.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/guoquan.plugin) | 锅圈食汇 签到与积分任务 | 脚本1 / 定时 | [`guoquan.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/guoquan.plugin) |
| [gyrfalcon.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/gyrfalcon.plugin) | GyrfalconVPN 解锁 VIP 节点 | 脚本1 | [`gyrfalcon.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/gyrfalcon.plugin) |
| [helloobike.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/helloobike.plugin) | 哈啰净化 | 重写4 / 脚本5 | [`helloobike.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/helloobike.plugin) |
| [hlwxx_remove_ads.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/hlwxx_remove_ads.plugin) | 黑料不打烊净化 | 重写16 / 脚本3 | [`hlwxx_remove_ads.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/hlwxx_remove_ads.plugin) |
| [hlyl.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/hlyl.plugin) | 活力伊利签到 | 脚本2 / 定时 | [`hlyl.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/hlyl.plugin) |
| [hongze.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/hongze.plugin) | 洪泽论坛 签到（多账号） | 脚本1 / 定时 | [`hongze.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/hongze.plugin) |
| [HP.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/HP.plugin) | 虎扑净化 | 重写11 | [`HP.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/HP.plugin) |
| [Keep.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Keep.plugin) | Keep净化 | 规则2 / 重写9 | [`Keep.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Keep.plugin) |
| [KuAn.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/KuAn.plugin) | 酷安全面净化 | 重写6 | [`KuAn.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/KuAn.plugin) |
| [laichong.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/laichong.plugin) | 莱充 签到与视频任务 | 脚本1 / 定时 | [`laichong.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/laichong.plugin) |
| [laoniangjiu.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/laoniangjiu.plugin) | 老娘舅中式快餐 签到与积分商城 | 脚本2 / 定时 | [`laoniangjiu.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/laoniangjiu.plugin) |
| [lbx.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/lbx.plugin) | 老百姓大药房 签到 | 脚本1 / 定时 | [`lbx.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/lbx.plugin) |
| [mgtv_vip.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/mgtv_vip.plugin) | 芒果tv解锁会员 | 脚本1 | [`mgtv_vip.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/mgtv_vip.plugin) |
| [midea.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/midea.plugin) | 美的服务签到 | 脚本3 / 定时 | [`midea.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/midea.plugin) |
| [migu_vip_share.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/migu_vip_share.plugin) | 咪咕视频解锁会员 | 脚本2 | [`migu_vip_share.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/migu_vip_share.plugin) |
| [mixc.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/mixc.plugin) | 一点万象 签到 | 脚本1 / 定时 | [`mixc.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/mixc.plugin) |
| [mlnb.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/mlnb.plugin) | 茉莉奶白 | 脚本2 / 定时 | [`mlnb.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/mlnb.plugin) |
| [MT.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/MT.plugin) | 美团App 12.67.403 | 规则46 / 重写2 / 脚本8 | [`MT.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/MT.plugin) |
| [mtb.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/mtb.plugin) | 磨题帮 解锁会员 | 脚本1 | [`mtb.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/mtb.plugin) |
| [ncxs.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/ncxs.plugin) | 奶茶先生 | 脚本2 / 定时 | [`ncxs.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/ncxs.plugin) |
| [nio.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/nio.plugin) | 蔚来 签到与惊喜商城 | 脚本2 / 定时 | [`nio.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/nio.plugin) |
| [nodeseek.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/nodeseek.plugin) | NS论坛 签到 | 脚本1 / 定时 | [`nodeseek.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/nodeseek.plugin) |
| [pdddk.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/pdddk.plugin) | 拼多多打卡（自动获取 CK） | 脚本3 / 定时 | [`pdddk.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/pdddk.plugin) |
| [Pinduoduo.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Pinduoduo.plugin) | 拼多多净化底栏与弹窗 | 规则18 / 脚本3 | [`Pinduoduo.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Pinduoduo.plugin) |
| [pingme.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/pingme.plugin) | PingMe 签到+视频奖励 | 脚本2 / 定时 | [`pingme.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/pingme.plugin) |
| [qqmusic.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/qqmusic.plugin) | QQ音乐 签到与金币领奖 | 脚本1 / 定时 | [`qqmusic.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/qqmusic.plugin) |
| [SF.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/SF.plugin) | 顺丰app净化 | 重写4 | [`SF.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/SF.plugin) |
| [Smzdm.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Smzdm.plugin) | 什么值得买净化 | 重写13 | [`Smzdm.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Smzdm.plugin) |
| [Soul.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Soul.plugin) | Soul净化 | 重写18 | [`Soul.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Soul.plugin) |
| [suileyoo.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/suileyoo.plugin) | 随乐游 签到 | 脚本1 / 定时 | [`suileyoo.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/suileyoo.plugin) |
| [T3.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/T3.plugin) | T3出行 | 重写16 | [`T3.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/T3.plugin) |
| [t3cx.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/t3cx.plugin) | T3打车 签到与福气任务 | 脚本2 / 定时 | [`t3cx.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/t3cx.plugin) |
| [TaskHotBiliVideo.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TaskHotBiliVideo.plugin) | bilibili星榜 | 定时 | [`TaskHotBiliVideo.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TaskHotBiliVideo.plugin) |
| [TB.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TB.plugin) | 贴吧净化 | 规则2 / 重写7 / 脚本2 | [`TB.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TB.plugin) |
| [teld.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/teld.plugin) | 特来电签到 | 脚本1 / 定时 | [`teld.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/teld.plugin) |
| [TH.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TH.plugin) | 途虎养车净化 | 重写7 | [`TH.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TH.plugin) |
| [TilingSales_ad_remove.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TilingSales_ad_remove.plugin) | 瓜子影视净化 | 重写17 / 脚本6 | [`TilingSales_ad_remove.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TilingSales_ad_remove.plugin) |
| [txsports-ad-clean.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/txsports-ad-clean.plugin) | 腾讯体育净化 | 脚本8 | [`txsports-ad-clean.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/txsports-ad-clean.plugin) |
| [TxvideoAD.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TxvideoAD.plugin) | 腾讯视频净化 | 规则2 / 脚本5 | [`TxvideoAD.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/TxvideoAD.plugin) |
| [WB.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/WB.plugin) | 微博净化Qx版 | 规则5 / 重写25 | [`WB.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/WB.plugin) |
| [weigang.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/weigang.plugin) | 卫岗牛奶签到 | 脚本3 / 定时 | [`weigang.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/weigang.plugin) |
| [wetalk.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/wetalk.plugin) | WeTalk 签到与视频奖励 | 脚本2 / 定时 | [`wetalk.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/wetalk.plugin) |
| [wuyouxing.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/wuyouxing.plugin) | 无忧行签到与每日任务 | 脚本2 / 定时 | [`wuyouxing.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/wuyouxing.plugin) |
| [wxnwhchd.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/wxnwhchd.plugin) | 皖小能/芜湖充换电 签到 | 脚本2 / 定时 | [`wxnwhchd.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/wxnwhchd.plugin) |
| [WxPureDominion.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/WxPureDominion.plugin) | WxPureDominion | 重写32 / 脚本2 | [`WxPureDominion.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/WxPureDominion.plugin) |
| [wytc.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/wytc.plugin) | 芜优停车 签到与积分任务 | 脚本2 / 定时 | [`wytc.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/wytc.plugin) |
| [XClean.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/XClean.plugin) | XClean | 脚本3 | [`XClean.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/XClean.plugin) |
| [xhey-ad-clean.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/xhey-ad-clean.plugin) | XCamera广告净化合集 | 重写15 / 脚本2 | [`xhey-ad-clean.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/xhey-ad-clean.plugin) |
| [xTerm256.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/xTerm256.plugin) | xTerm256 | 重写1 | [`xTerm256.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/xTerm256.plugin) |
| [xxcd.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/xxcd.plugin) | 星星充电 签到与任务 | 脚本1 / 定时 | [`xxcd.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/xxcd.plugin) |
| [xzimu-unlock.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/xzimu-unlock.plugin) | X字幕 (xzimu) 无限翻译次数 | 脚本4 | [`xzimu-unlock.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/xzimu-unlock.plugin) |
| [ymxk.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/ymxk.plugin) | 悦马星空 签到 | 脚本4 / 定时 | [`ymxk.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/ymxk.plugin) |
| [Youtube.plugin](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Youtube.plugin) | YouTube 自动增强 | 重写6 / 脚本7 | [`Youtube.plugin`](https://raw.githubusercontent.com/Wowo82/ZenmoFeiShi-Qx-Loon/main/plugins/Youtube.plugin) |

### 方式 B：离线 zip

1. 下载 [Releases 最新版](https://github.com/Wowo82/ZenmoFeiShi-Qx-Loon/releases/latest) 里的 `ZenmoFeiShi-Qx-Loon.zip`（或仓库根目录同名 zip）并解压。
2. 把 `Loon脚本/` 里的 47 个 `.js` 复制到 Loon 的本地脚本目录（文件 App → iCloud 云盘 → `Loon` → `Scripts`，没有就放 `Loon` 根目录）。
3. 导入 `Loon插件/` 下需要的 `.plugin`（文件 App 点开 → 分享 → 用 Loon 打开；或 Loon → 配置 → 插件 → `+` → 从文件导入）。
4. 详细说明见离线包内的 `使用说明.md`。

### 安装后检查

- Loon → 配置 → 插件：确认插件开关已打开。
- 确保 MitM 证书已安装并信任、MitM 已开启、Loon 通知权限已允许。
- 插件已自带 MITM 域名、重写规则、脚本规则、定时任务，**不需要**再手写 QX 的 `[rewrite_local]` / `[task_local]` / `[mitm]`。
- 如果 QX 里也启用了同一套规则，请关闭 QX 对应规则，避免双重改写 / 双重签到。
- 抓取 CK 类脚本：首次按通知提示打开对应 App / 小程序一次（进入「我的」、会员页或活动页）触发抓取，之后由定时任务自动运行。
- QX 与 Loon 的存储互相独立，**旧 CK 不会迁移**，需要在 Loon 下重新抓一次。

---

## 与 Quantumult X 的差异（转换对照）

### 配置层

| Quantumult X | Loon |
|---|---|
| `[rewrite_local]`：`pattern url reject` / `reject-200` / `reject-img` / `reject-dict` / `reject-array` | `[Rewrite]`：`pattern reject` 等（去掉 `url`） |
| `pattern url 302 地址` / `307` | `pattern 302 地址` / `307` |
| `pattern url jsonjq-response-body 'jq...'` | `pattern response-body-json-jq 'jq...'` |
| `pattern url request-header ...` | `pattern header-replace 头名 值`（本仓库为 `header-replace Accept-Encoding identity`） |
| `script-request-header` / `script-request-body` | `[Script]` `http-request`，`requires-body=false/true`（二进制请求加 `binary-body-mode=true`） |
| `script-response-header` / `script-response-body` | `http-response`，`requires-body=false/true`（二进制响应加 `binary-body-mode=true`） |
| `script-echo-response` | `http-request`，兼容层把返回的 `{status,headers,body}` 包成 `{response:{...}}` |
| `host` / `host-suffix` / `host-wildcard` / `host-keyword` / `ip-cidr` / `ip6-cidr` | `[Rule]` `DOMAIN` / `DOMAIN-SUFFIX` / `DOMAIN-WILDCARD` / `DOMAIN-KEYWORD` / `IP-CIDR`（+`no-resolve`）/ `IP-CIDR6` |
| `[mitm] hostname = ...` | `[MITM] hostname = ...` |
| `[task_local]` 定时 | `[Script]` `cron "分 时 日 月 周" script-path=..., tag=...` |
| `require-devices=...` | Loon 无此能力，已忽略 |

### 脚本 API 兼容层（注入到每个 JS 顶部）

| Quantumult X 写法 | Loon 中的实现 |
|---|---|
| `$prefs.valueForKey/setValueForKey/removeValueForKey/removeAllValues` | 封装到 `$persistentStore.read/write` |
| `$task.fetch(opts)` | `$httpClient` 的 Promise 封装；支持 `opts.policy`→`node`、`auto-cookie`、`redirection` |
| `$notify(t,s,b,opts)` | `$notification.post`；`open-url`→`openUrl`、`media-url`→`mediaUrl` |
| `$environment` | 补齐 `{app:"Loon", variables:{}}` |
| `$response.statusCode` | 映射为 `$response.status` 的同值别名 |
| `$response.bodyBytes` / `$request.bodyBytes` | 二进制模式下 `body` 为 `Uint8Array`，兼容层挂 `bodyBytes` 返回 `ArrayBuffer` |
| `$request.sessionIndex` / `$response.sessionIndex` | 用 URL 哈希生成相同纯数字 ID（供哈啰净化关联请求/响应） |
| `$done({bodyBytes})` | 转为 `$done({body: Uint8Array})` |
| `$done({status:"HTTP/1.1 200 OK", headers, body})` | 转为 `$done({response:{status, headers, body}})` |
| `$done()`（HTTP 场景） | 转为 `$done({})`，避免被 Loon 当成「中断请求」 |
| cron 场景访问 `$request` / `$response` | 兼容层补为 `undefined`，`if ($request)` 不再报 ReferenceError |
| 顶层 `return`（CalShot、hongze、LKXDYF、SLY） | 自动包一层函数，避免 `Illegal return statement` |

---

## 已知限制

1. **`response-body-json-jq`**：`WB.plugin`（微博净化）等插件的 jq 表达式很长（含 `?` 可选链、`def` 函数等语法），依赖较新版本 Loon 内置 jq；个别规则若不生效属 jq 版本差异，可看 Loon 日志确认。
2. **`TB.plugin` 的两条贴吧主净化规则**：引用 app2smile 仓库的 `tieba-json.js` / `tieba-proto.js`（不属于上游仓库、无法离线转换），插件里保留原远程地址；如在 Loon 下异常，停用这两行即可，`TB.plugin` 其余规则不受影响。
3. **哈啰净化（`helloobike.plugin`）**：QX 用 `sessionIndex` 关联「请求捕获的密钥」与「响应改写」；Loon 无该字段，已用 URL 哈希模拟，极端并发同 URL 请求理论上可能串数据。
4. **`require-devices` 已丢弃**：原作者原规则限制只在自己设备运行；转换后任意设备均可运行对应定时任务与脚本。
5. **`SLY.js` 小修正**：原脚本在「未抓到请求头」分支 `$done()` 后没有 `return`，已补 `return;`（Loon 不会在 `$done()` 后终止脚本），避免继续解析空值报错。
6. **版本要求**：使用 Loon 经典 `[Rewrite]` / `[Script]` 语法，Loon 3.x 均可用（3.5.1+ 同样兼容）；`binary-body-mode`、`response-body-json-jq` 需较新的 Loon 3.x。
7. **验证范围**：已通过 47 个脚本编译检查、86 个模拟 Loon 运行时场景、17 项兼容层单元测试；**未在真实 Loon 上逐条实测**，二进制请求体改写（腾讯视频 i.video、YouTube player 等）建议导入后实测。

---

## 上游与致谢

- **上游仓库**：[ZenmoFeiShi/Qx](https://github.com/ZenmoFeiShi/Qx) — 作者 [@ZenmoFeiShi](https://github.com/ZenmoFeiShi)，本仓库的全部规则与脚本均来自该仓库（基准 commit `14d1aa6`，2027-01-01）。
- 上游仓库内引用的原脚本/规则作者：TG@ZenmoFiShi、怎么肥事、app2smile、可莉 等。
- 本仓库仅做 Quantumult X → Loon 的格式转换与 API 兼容层适配；如上游更新，欢迎以上游为准。

## 目录结构

```
ZenmoFeiShi-Qx-Loon/
├── README.md                 # 本文件（含上游仓库说明与插件导入地址）
├── plugins/                  # 63 个 .plugin，脚本走本仓库 scripts/ 的 raw 地址（在线导入用）
├── scripts/                  # 52 个已注入 QX→Loon 兼容层的 JS
├── tools/                    # 转换器、同步脚本与验证工具
├── .github/workflows/        # 定时同步上游（GitHub Actions）
├── .upstream_commit          # 当前同步的上游 commit
├── conversion-report.json    # 机器可读的转换清单
└── ZenmoFeiShi-Qx-Loon.zip   # 离线包（插件内为本地脚本引用）
```

## 重新生成 / 自动同步

```bash
git clone --depth 1 https://github.com/ZenmoFeiShi/Qx /tmp/upstream
python3 tools/sync_package.py --upstream /tmp/upstream --out . \
  --repo Wowo82/ZenmoFeiShi-Qx-Loon --branch main \
  --commit "$(git -C /tmp/upstream rev-parse HEAD)" --commit-date "$(date +%F)"
node tools/loon_smoke_test.js ./out
node tools/shim_unit_test.js ./out
```

> 上游仓库：<https://github.com/ZenmoFeiShi/Qx>
