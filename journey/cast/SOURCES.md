# 三维人物素材来源

这里的人物是按通用成年人体数据生成的虚构角色。原始网格、形变、权重、服装和材质取自 MakeHuman 项目。官网运行时从本站读取模型和 WebP 贴图。

两位助手的近景另取站内[设计分镜](../art/briefing.jpg)中 256 × 256 像素的肤色样本，按绑定姿态的五官位置贴入皮肤材质。眼球独立着色，眼周、耳侧和发际逐渐淡出这块采样。分镜不可用时保留基础皮肤贴图。眉形、虹膜、眼部反光、近景衣纹和纽扣由程序绘制。`hair.js` 按模型头部截面生成发束和耳饰，随头部骨骼运动。

## 许可与作者

- [MakeHuman 官方仓库许可说明 C 节](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md#c-the-license-for-the-bundled-assets)列明随项目提供的基础网格、形变、纹理、服装等数据采用 [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)。[原始数据许可全文](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md)。
- [MakeHuman 官方系统资产目录](https://download.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)与[所用 CC0 系统资源包](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip)。包内使用的服装、发型、眼睛和材质定义文件标注 CC0。
- 署名沿用原始文件的记录。基础数据为 Data Collection AB、Joel Palmius、Jonas Hauquier，部分形变数据原作 Manuel Bastioni。官方资源包作者名为 makehuman_system。

## 数据对应关系

| 本地用途 | 原始资产 |
| --- | --- |
| 身体、关节、蒙皮 | [hm08 base.obj](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj)、[default_weights.mhw](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/rigs/default_weights.mhw) |
| 成年人基础形变 | [macrodetails](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/targets/macrodetails) 中的 asian-male-young、asian-female-young、caucasian-male-young、caucasian-female-young |
| 面部与手部贴图 | skins/young_asian_male、skins/young_asian_female |
| 眼睛与眉睫 | eyes/high-poly、eyes/materials/brown、eyebrows/eyebrow001、eyelashes/eyelashes01 |
| 发型 | hair/short01、short02、short03、bob02、ponytail01 |
| 服饰 | clothes/male_elegantsuit01、male_casualsuit06、female_elegantsuit01、female_casualsuit01、shoes03 |

`models.js` 收录按角色尺寸重新拟合的顶点、三角面、UV 与骨骼权重。导出时去除衣着内部遮挡网格，组合衬衣和长裤，调整表情、裤长与鞋型。面部、手部贴图按保留的 UV 范围遮罩，纹理转码为 WebP。`actors.js` 在场景中设置脸部轮廓、眼镜、服饰颜色、手势、坐姿、关节运动与道具跟随。运行时代码使用本站已有的 Three.js。

## Blender 近景精修

`tailored.js` 由上述站内网格在 Blender 5.3.1 中加工并导出。两位助手共用一件细分上衣，另做翻领、纽扣、肩褶和袖口，沿用原有骨骼权重。创始人的西装、发型及近景角色的面部与手部使用原网格和按索引存储的偏移。每个顶点另存一档烘焙遮蔽值。偏移单位为 1/8 毫米。

近景网格缺失时继续使用 `models.js`。角色动作、握持姿势、发丝、眼镜与细条纹织物均在浏览器中实时计算。衣料褶皱由网格和材质共同表现，随骨骼运动。

## 近景面部表演

`facial.js` 来自同一套人物素材。两位助手各有六组 Blender 形态键，分别调整中性脸型、眼睑、笑肌、眉弓、唇颌和左右表情差异。导出数据记录对应皮肤及睫毛的顶点序号与偏移，单位为 0.1 毫米。浏览器先校验网格顶点数，再将中性脸型写入基础网格，其余形态由实时表演控制。若形态文件未载入或网格不匹配，人物保留原有着色器表情。
