# 明境

[明境官网](https://mingjinggroup.github.io/official/)展示明境设计的室内外业务、明境科技的应用和游戏开发、明境咨询的测评和民俗服务、明境影视的视频制作、明境创意的写作和剧本服务。首页的「去看写实图」直接打开住宅相册，「进入全景看房」打开同一个案例的模型全景。点击案例左上角的「返回官网」回到明境首页。官网的日夜对比使用原项目图片，产品界面和手记为互动示例，小花园可在浏览器直接试玩。

[邮箱登录后免费下载家具清单](./dongmazhai-home/construction/)汇总 A、B 两版。差值按参考款减设计值计算，空白表示没有对应尺寸记录。

## 六层开场

[明境 MINGJING · 创始人视角](./journey/) 由 32 幕写实分镜串联六个楼层。首次直达首页时播放，右上角可跳过，首页可重播。跳过或看完后，当前标签页记住选择。站内返回、访问带锚点的首页或系统开启减弱动态时，直接显示首页。

- 滚一格、在手机上下滑一次、按方向键或点击前后按钮，切换一幕。右侧数字直达对应楼层。按 Esc 关闭预览、退出游戏或返回官网。
- 一层点击[平板](./journey/#shot=4)切换东马寨客厅两种布局及夜景。二层点击[眼镜](./journey/#shot=8)进入童年、游戏和未来三个场景。[能量靶场](./journey/#shot=10)支持触控、计分、退出和继续游览。
- 三层展示陪伴与倾听、国学讲堂和[八卦转太极](./journey/#shot=15)。四层从[月下古桥](./journey/#shot=16)切到太空与古罗马，再拉远到剪辑台。五层从[创意会议](./journey/#shot=21)到分镜和录音。六层展示草图、模型与材料，点击[评图大屏](./journey/#shot=26)可以切换三幅示意图。
- 人物、办公场景和片场是静态概念画面。光影、花瓣、星光、图案变化和镜头转场由浏览器绘制。东马寨使用本站已公开的设计图。明境教育的预览为示例占位，不代表已开课或学员实绩。

开场使用原生网页与站内图片，无需构建或 WebGL。`journey/gate.js` 负责首次访问和重播，`tour.js` 管理顺序与操作，`stills.js` 负责原图解码、裁切、热点定位与转场。载入当前画面后只预读相邻两幕。旧的分镜编号仍可直接打开，新增镜头使用 `5a`、`5b`、`22a`、`25a`。从仓库根目录启动静态服务器后，打开 `/journey/` 可随时复看。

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
