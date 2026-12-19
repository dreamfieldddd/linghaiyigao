# 林荫版 · UE5 校园漫游

2026-12-19 的「林荫版」UE5 工程（Unreal Engine 5.8），对应本机 `outputs/LinghaiGrove`。

## 目录

| 路径 | 说明 |
|---|---|
| `LinghaiGrove/Linghai.uproject` | UE 5.8 工程入口（默认地图 `/Game/Campus/Linghai`） |
| `LinghaiGrove/Config/`、`LinghaiGrove/Content/` | 工程配置与全部场景/模型/贴图/音频资源（Saved、Intermediate、DerivedDataCache 不入库） |
| `启动UE5校园漫游_林荫新版.cmd` | 一键启动第一人称漫游（需要本机安装 UE 5.8） |
| `林荫新版说明.md` | 本版更新内容、全部按键操作、校对说明 |
| `校园漫游说明与署名.md` | 素材出处与署名 |
| `林荫版实机校对/` | 实机截图：食堂前、种子校徽、宿舍楼梯、点球、柳树路、国旗阵风等 |

## 怎么打开

1. 安装 **Unreal Engine 5.8**（Epic Games Launcher）。
2. 双击 `启动UE5校园漫游_林荫新版.cmd`；脚本会自动查找本机 UE 5.8 的 `UnrealEditor.exe`（默认找 `E:\ue5\UE_5.8\` 和 Epic 默认安装目录，也可以用环境变量 `UE_EDITOR` 指定）。
3. 或者右键 `LinghaiGrove/Linghai.uproject` → *Switch Unreal Engine Version* 选 5.8，然后打开工程。

> 这是工程源码，不是打包好的独立游戏；需要编辑器才能运行（脚本用 `-game` 模式启动）。
> 网页版 <https://linghaiyigao.bond/> 仍是旧版 Three.js 漫游，UE5 工程无法直接在浏览器中运行。

完整操作说明见 [`林荫新版说明.md`](林荫新版说明.md)。
