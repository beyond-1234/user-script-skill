# Userscript Agent Skill

> Tampermonkey Userscript 的 Agentic 开发工作流 —— Coding Agent 发现真实页面、修补 source-of-truth 文件、通过 Tampermonkey MCP 部署，并使用 Chrome DevTools MCP 在真实浏览器中验证行为。

**版本：** 1.0.0 · [变更日志](CHANGELOG.md)

**其他语言版本：** [English](README.md) | **简体中文**

## 目录

- [总览](#总览)
- [功能特性](#功能特性)
- [设计决策](#设计决策)
- [架构](#架构)
- [快速开始](#快速开始)
- [MCP 安装说明](#mcp-安装说明)
- [工作原理](#工作原理)
- [验证分层](#验证分层)
- [工具决策矩阵](#工具决策矩阵)
- [仓库结构](#仓库结构)
- [文档导航](#文档导航)
- [验收场景](#验收场景)
- [成功标准](#成功标准)

## 总览

本仓库定义了一套使用 Coding Agent 构建、部署和验证 Tampermonkey Userscript 的实用 agentic 工作流。

核心理念不是重新发明浏览器工具或 Userscript 基础设施，而是编排已经可用的真实组件：

- **Chrome DevTools MCP** —— 页面检查、DOM 分析、Console 检查、网络验证与浏览器交互
- **Tampermonkey MCP** —— 脚本列出、读取、修补与部署
- **文件系统与终端工具** —— 源码管理、本地构建与产物生成

交付物有三样：**Skill**（Agent 的知识与行为规范）、**Workflow**（Agent 如何调用 MCP）、**Project Convention**（Agent 如何以 source-of-truth 结构维护大型 Userscript）。

## 功能特性

- **端到端工作流** —— 发现 → 分析 → 修补 → 构建 → 部署 → 验证，真实浏览器验证为最终权威（见 [SKILL.md](SKILL.md)）
- **Source-of-truth 检测** —— Agent 在编辑前识别权威文件，绝不直接修补生成产物
- **最小权限设计** —— 只使用必要的 `@grant` 与 `@connect` 规则，杜绝宽泛默认值
- **SPA 感知** —— 动态 UI 被视为持续重渲染的系统，而非静态页面
- **浏览器验证为最终权威** —— 本地构建成功是必要条件，但永远不是充分条件
- **有界重试** —— 带失败分类的有限重试循环，而不是无限自修复
- **离线降级模式** —— 当 MCP 环境门禁不满足时，Agent 仍能根据用户描述产出单文件 Userscript，附带明确的作用域 metadata 与未验证状态声明
- **双交付模式** —— 简单任务用单文件快速模式，多文件或可复用任务用多文件脚手架模式（rollup + rollup-plugin-userscript），由零依赖的 `scripts/scaffold.mjs` 生成

## 设计决策

本项目刻意**不**重新实现已存在的东西：

| 不构建 | 原因 |
|---|---|
| 新的 Browser MCP | `chrome-devtools-mcp` 已提供面向 coding agent 的页面检查、console、网络、截图与交互能力 |
| 新的 Userscript MCP | `tampermonkey-mcp` 已提供 `tampermonkey_list / get / patch / put / delete` |
| Runtime bridge | 推迟到真实需求出现（"这个 DOM 是哪个 Userscript 创建的？"、"这个监听器是谁注册的？"）且 Chrome DevTools MCP 无法高效回答时 |
| 用户观察模式 | v1 范围之外 |

差异化在于**两个 MCP 之上的 Userscript agentic 工作流**，而非底层工具。第一版不构建任何新的 MCP server。

## 架构

```text
                         ┌──────────────────────┐
                         │     Coding Agent     │
                         │  (Claude / OpenCode / │
                         │   Cursor / Gemini)   │
                         └──────────┬───────────┘
                                    │
                             Userscript Skill
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
                    ▼                               ▼
          Tampermonkey MCP                  Chrome DevTools MCP
                    │                               │
                    ▼                               ▼
             Tampermonkey                       Chrome
                    │                       ┌───────┴───────┐
                    │                       │               │
                    │                      DOM           Console
                    │                       │               │
                    │                    Network         Runtime
                    └───────────────┬───────┴───────────────┘
                                    │
                                    ▼
                              Target Website
```

## 快速开始

1. **放置 skill** 到你的 Agent 加载技能的位置，例如 pi 使用 `~/.pi/agent/skills/user-scripts-skill/`，或任何 Agent Skills 标准位置。
2. **提供运行时前置条件**（安装细节见 [MCP 安装说明](#mcp-安装说明)）：
   - 安装了 Tampermonkey 的真实浏览器
   - 连接该浏览器的 `chrome-devtools-mcp`（使用 `--auto-connect` 才能看到用户已安装的扩展）
   - 已连接并可用的 `tampermonkey-mcp`
3. **提出功能需求**，例如"给这个页面的视频卡片加一个下载按钮"。Agent 端到端处理发现、修补、部署与实时验证。

无需真实网站的可运行端到端演示，参见 [examples/real-site-demo/](examples/real-site-demo/)。

## MCP 安装说明

### 浏览器扩展（两个都必需）

| 扩展 | 版本要求 |
|---|---|
| Tampermonkey（[tampermonkey.net](https://www.tampermonkey.net/)） | `tampermonkey_put`（创建）与 `tampermonkey_delete` 需要 **5.6+**；`list`/`get`/`patch` 任意版本可用 |
| Tampermonkey Editors（[Chrome Web Store](https://chrome.google.com/webstore/detail/lieodnapokbjkkdkhdljlllmgkmdokcm)） | 1.0.6+ |

### tampermonkey-mcp

```json
{
  "mcpServers": {
    "tampermonkey": {
      "command": "npx",
      "args": ["-y", "tampermonkey-mcp@latest"]
    }
  }
}
```

Agent 会调用 `tampermonkey_get_connection_code`；你在 Tampermonkey Editors 弹窗（"Local editor via WebSocket: paste or type your one-time code"）中粘贴一次性连接码。

### chrome-devtools-mcp：务必使用 `--auto-connect`

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": ["chrome-devtools-mcp@latest", "--autoConnect"]
    }
  }
}
```

不加 `--auto-connect`（Chrome 144+）时，MCP 服务器会**自己拉起一个全新配置文件（profile）的 Chrome 实例**——你安装的扩展（Tampermonkey、Tampermonkey Editors）、登录态等都不存在，工作流看不到用户环境。`--auto-connect` 会复用你正在运行的 Chrome：

1. 为该实例启用远程调试：`chrome://inspect/#remote-debugging` → 打开 "Allow remote debugging" → 在弹出的连接确认框中点 **Allow**。
2. 重启 agent，MCP 即连接到运行中的 Chrome（默认配置文件）。

旧版 Chrome 或沙箱环境：改用 `--browser-url`，并用非默认配置文件启动 Chrome：`chrome --remote-debugging-port=9222 --user-data-dir=<目录>`，然后让 MCP 指向 `http://127.0.0.1:9222`。

**参考链接**

- Chrome DevTools MCP 官方发布与使用指南：<https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session>

## 工作原理

Agent 遵循 [SKILL.md](SKILL.md) 定义的工作流：

```text
发现 → 分析 → 修补源码 → 构建产物 → 通过 Tampermonkey MCP 部署 → 重新加载并验证
```

失败被归类为固定分类法（`BUILD_ERROR`、`SCRIPT_LOAD_ERROR`、`DOM_NOT_FOUND`、`SPA_LIFECYCLE_ERROR`、`INVISIBLE_INJECTION`、`BEHAVIOR_ERROR`、`VERSION_ERROR`），每种映射到最小的纠正动作，并带有限重试（默认 3 次）。

## 验证分层

"看起来正常"不是结论。验证是分层的：

```text
Level 1  构建      npm run build / 产物可解析为合法 JavaScript
Level 2  脚本      Tampermonkey 中存在脚本、版本正确、已启用
Level 3  页面      URL、标题、脚本已加载
Level 4  DOM       目标节点已注入，例如按钮数量 = 12
Level 5  行为      点击 / 输入 / 导航产生预期效果
Level 6  Console   无新增严重错误
Level 7  网络      请求、状态、响应与功能一致
```

## 工具决策矩阵

Agent 不能混淆工具职责：浏览器问题找 Chrome，脚本问题找 Tampermonkey，源码问题找文件系统。

| 问题 | 工具 |
|---|---|
| 当前页面是什么？/ 页面 DOM / 查找元素 / 截图 | Chrome DevTools MCP |
| Console / Network / 点击 / 输入 / 执行 JS | Chrome DevTools MCP |
| 存在哪些 Userscript？读取 / 创建 / 修改 / 删除 | Tampermonkey MCP |
| 源码修改 | Coding Agent 文件系统 |
| 构建 / Git | Coding Agent 终端 |

## 仓库结构

```text
user-scripts-skill/
├── SKILL.md                  行为契约 + 资源地图（含 frontmatter）
├── README.md                 英文 README
├── README.zh-CN.md           中文 README
├── LICENSE                   MIT 许可证
├── references/               按需加载的知识模块
│   ├── workflow.md           阶段执行细节（Tampermonkey MCP 特有）
│   └── mcp-environment.md    MCP 连通性就绪检查表
├── templates/
│   ├── vanilla/              单文件 JavaScript 起点
│   └── multi-file/           零依赖 rollup 骨架（元数据在 meta.js，自动 @grant）
├── scripts/
│   └── scaffold.mjs          零依赖脚手架：从模板生成多文件项目
├── examples/
│   ├── mvp-download-button/  验收场景（程序化验证文档）
│   └── real-site-demo/       可运行演示：mock 站点 + 构建 + UI 验证
```

## 文档导航

| 文档 | 受众 | 用途 |
|---|---|---|
| [SKILL.md](SKILL.md) | Agent | 执行契约：交付模式、工作流、连接与版本门槛、兜底部署、完成定义 |
| [references/](references/) | Agent | 执行期间按需加载的聚焦知识模块 |
| [templates/multi-file/README.md](templates/multi-file/README.md) | Agent + 人类 | 多文件脚手架用法、命令与构建流水线 |
| [examples/](examples/) | 人类 + Agent | 验收场景与可运行的端到端演示 |

## 验收场景

第一个真实 benchmark：

> 给相关页面条目添加一个可见的下载按钮，并验证部署后它在实时浏览器中正常工作。

这覆盖了发现、DOM 定位、source-of-truth 检测、修补、部署、验证与 SPA 韧性。程序化验收脚本见 [examples/mvp-download-button/](examples/mvp-download-button/)，可运行演示见 [examples/real-site-demo/](examples/real-site-demo/)。

验证用例：

- **Case 1 — 简单 DOM**：添加按钮；验证 发现 → 修补 → 重载 → 验证
- **Case 2 — SPA**：为每个视频卡片添加按钮；验证路由变化、动态 DOM、MutationObserver
- **Case 3 — 网络**：按钮调用 API；验证 `GM_xmlhttpRequest`、`@connect`、网络
- **Case 4 — 大型 Userscript**（5000–15000 行）：验证 source-of-truth、上下文管理、窄修补
- **Case 5 — 植入 Bug**（选择器失效、API 404、SPA 路由 Bug）：验证 Agent 能发现、修复并重新验证

## 成功标准

项目以结果衡量，而不是以文档写得好不好衡量：

- **S1–S3** —— 用户只说"给这个页面加 X"；Agent 无需用户复制任何 DOM 即可找到目标 DOM、修补 Userscript 并更新 Tampermonkey
- **S4–S6** —— Agent 自己刷新页面、自行判断成功与否，并携带浏览器证据报告通过/失败
- **S7** —— 失败后，Agent 在有界重试循环内修复并重新验证
- **S8–S10** —— 大型项目从不直接修补 `dist`，Agent 从不读取整个项目，权限保持最小

项目定位为标准 **Agent Skills** 包而非 Claude Code 专属插件：任何支持 Skills + MCP 的 Agent（OpenCode、本地模型及其他 harness）都可以使用，无需为每个 Agent 重写一套 Userscript 工具链。
