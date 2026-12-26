# 明境

[明境官网](https://mingjinggroup.github.io/official/)展示明境设计的室内外业务、明境科技的应用和游戏开发、明境咨询的测评和民俗服务、明境影视的视频制作、明境创意的写作和剧本服务。首页的「去看写实图」直接打开住宅相册，「进入全景看房」打开同一个案例的模型全景。点击案例左上角的「返回官网」回到明境首页。官网的日夜对比使用原项目图片，产品界面和手记为互动示例，小花园可在浏览器直接试玩。

[邮箱登录后免费下载家具清单](./dongmazhai-home/construction/)汇总 A、B 两版。差值按参考款减设计值计算，空白表示没有对应尺寸记录。

## 六层开场

[明境 MINGJING · 创始人视角](./journey/) 使用站内 Three.js 与原生浏览器接口。无需安装包或构建步骤。首次直达首页会播放开场，点击右上角可跳过，首页标语上方可重播。系统开启减弱动态、站内返回或访问带锚点的链接时直接展示首页。关闭或走完开场后，当前标签页通过 `sessionStorage` 记住选择。禁用存储时仍可跳过。

- 用滚轮、上下滑动、方向键或前后按钮切换镜头。右侧楼层可直达任意板块。拖动可环顾，双击回正。出现移动提示时，用 W、A、S、D 在镜头附近前后左右移动。按 Esc 依次退出游戏或预览、返回官网。
- 一层点平板查看东马寨两种布局及夜景。二层点「戴上眼镜」，可在三段体验间切换。进入靶场后首发开始计时，支持连射、触控、重开和退出。
- 三层分别展示陪伴场景与传统图案。四层从古风、太空、古罗马片场拉远至剪辑室。五层展示创意会议。六层点大屏切换草图、模型及效果图，实训内容标为示例占位。
- 大楼、人物与工作场景均为创意演绎。东马寨预览使用本站已公开的设计图。教育示例用于展示设计流程，不代表已开课或学员实绩。

[未来世界](./journey/#shot=11) · [制作现场](./journey/#shot=20) · [创意会议](./journey/#shot=22)

开场直接绘制三维场景。建筑、机器人、摄影器材和家具主要由程序构建，人物使用[本站骨骼和贴图](./journey/cast/SOURCES.md)。影视层的三段片中画面使用本地背景图，叠加灯光、花瓣、碎石或尘埃。拉远时用离屏渲染将画面送入监视器。三个片中场景没有自由步行，其他镜头的移动范围按展品距离限制。

未来世界包括桥面车流、海面波光、空中摆渡机和机械伙伴。影视制作室在灯具的光锥内计算悬尘散射。会议桌上方的六件立体作品可以从不同角度观察。人物的视线、眨眼、呼吸与手势按各自的动作节奏更新。

`journey/surfaces.js` 按需载入[扫描材质与环境贴图](./journey/surfaces/SOURCES.md)。WebGL 2 下，地坪与会议桌用镜像相机计算反射，并裁去平面下方的物体。材质加载完成前使用程序纹理和本地光照探针。城市露台单独计算雨水与湿地反射。运行时无需访问第三方素材站。

入口隔离在 `journey/gate.js`，场景与交互由 `journey/tour.js` 管理。每次只保留当前楼层或场景所需的资源。主画面按设备像素密度绘制，最高 2.5 倍且总像素有上限。根据画布大小和设备支持情况选择多重采样、材质反射、深度接触阴影和高光扩散。贴图单独重试，人物骨骼数据不可用或无法启动 WebGL 时返回首页。测试时建议用新的标签页检查首次进入，再检查重播、项目卡返回、小游戏退出、楼层跳转与现有案例链接。

## 原木 · 家宅

案例源文件位于 `dongmazhai-home/`。以下文件说明均相对此目录。

住宅室内设计 H5。打开[在线看房](https://mingjinggroup.github.io/official/dongmazhai-home/)后，可从底部切换空间，用左右方向键或滑动浏览机位。手机横屏可以看到更多细节。

[阅读起居](https://mingjinggroup.github.io/official/dongmazhai-home/#plan=A&view=0) · [大桌围坐](https://mingjinggroup.github.io/official/dongmazhai-home/#plan=B&view=0) · [家具尺寸](https://mingjinggroup.github.io/official/dongmazhai-home/#mode=plan&item=sofa) · [吊顶灯光](https://mingjinggroup.github.io/official/dongmazhai-home/#mode=lights&room=kitchen) · [模型全景](https://mingjinggroup.github.io/official/dongmazhai-home/#plan=B&view=0&mode=pano)

还可以直接打开[夜间客厅](https://mingjinggroup.github.io/official/dongmazhai-home/#plan=B&time=night&view=0)、[沙发比选](https://mingjinggroup.github.io/official/dongmazhai-home/#mode=seats)和[西北书房漫游](https://mingjinggroup.github.io/official/dongmazhai-home/#plan=A&view=3&mode=walk)。

## 浏览

- 32 个机位，客厅有两种布置。可切换日夜，点「比选」对照不同沙发和长桌尺寸。
- 「户型图」内选择家具可查看位置、尺寸、材质和布置说明。门窗按设计尺寸重新绘制，厨卫采用集成吊顶。
- 42 张 6144 × 3072 模型全景，支持拖动、缩放和自动环视。标有「原全景」的机位可通过灯光设计查看新版吊顶。
- 「看动线」提供模型俯视和室内漫游。使用方向键或屏幕按键移动。全景和漫游需要浏览器支持 WebGL。

写实图为设计效果图，模型用于查看空间关系。门窗、家具和灯位尺寸应在施工前现场复核。

## 本地预览

这是静态站点，资源使用相对路径，直接从仓库根目录提供 HTTP 服务即可。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

在浏览器打开 `http://127.0.0.1:8080/`。GitHub Pages 发布源为 `main` 分支的根目录，保留 `.nojekyll`。

## 文件

- `index.html`、`style.css` 负责界面和响应式布局。
- `js/app.js` 包含户型、家具、视角和灯光交互。
- `js/assets.js` 是站点图片清单，`img/` 保存 WebP 资源。
- `js/craftA.js`、`js/craftB.js` 保存两种客厅布局的模型细节。
- `js/three.min.js` 为 Three.js r128，MIT 许可证保留在文件头。

## 设计需求和施工交底

进入[设计我的家](https://mingjinggroup.github.io/official/studio/)，上传至少一张自己的完整户型图，门窗设计图或参数表选传。风格与客厅布局支持多选、手写和随机搭配，常用文案可点选后修改。称呼选填，手机号和微信号至少填写一项。无需手动建立房间或定位门窗。

生辰与陈设为可选项，默认关闭。启用后可提供公历生日或已有四柱，原始信息随私有需求包交付。关闭会清空该区输入，已下载的旧包请另行保管。

浏览器在本机生成 ZIP，包含需求单、`brief.json` 和图纸原文件。勾选授权并点击「生成并提交需求包」会将这些资料和联系方式上传到明境设计后台，收到回执即提交成功。「只下载 ZIP，不上传」仅生成本地文件，可通过微信私发。设计师收到资料后会核对户型和门窗位置。请勿将含有联系方式和私人图纸的 ZIP 提交至公开仓库。

[原住宅施工明细](https://mingjinggroup.github.io/official/dongmazhai-home/construction/)登录后可免费下载，包括 8 册 PDF、19 张矢量图及两版家具清单。图示为方案协调资料，现场尺寸、机电、防水及构造需专业复核。

## 业务收件

官网按所选服务将咨询交至对应的五个板块。[业务控制台](console/)需管理员凭证，可按板块与跟进状态筛选、查看详情、下载需求包及填写跟进记录。请勿把密钥、需求或客户资料写入本仓库。

## 全套素材

从官网案例资料、施工明细页或看房「设计手记」选择「一键下载全部素材」。邮箱验证通过后自动打包，期间请保持页面打开。ZIP 约 130 MB，完整解压后用桌面 Chrome 打开 index.html。含网页看房模型，未提供 Blender 或 Unity 工程。

整包仅在会员浏览器内生成，勿将 ZIP 提交到公开仓库。修改看房页、图片、脚本或施工资料后，发布前在 MJHome 根目录运行 python3 明境业务后台/tests/pack-index.py 重建 pack.js 中的文件清单，并更新引用版本。任何文件校验不通过时均停止打包。
