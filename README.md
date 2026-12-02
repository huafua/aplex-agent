# Aplex Agent

Aplex Agent 是一个基于 Node.js 的轻量级大模型 Agent 示例。它通过兼容 OpenAI Chat Completions 格式的 API 调用大模型，并根据模型返回的结构化 JSON 决定是否调用本地工具。

## 功能特性

- 支持配置大模型名称、API Key 和服务地址
- 支持向模型提供自定义工具及参数说明
- 支持模型发起工具调用，并在获得工具结果后继续推理
- 内置加法、减法、乘法、除法和问候工具示例
- 提供统一的 JSON 输出结构与简洁的错误返回
- 使用 Node.js 原生 `fetch`，无需第三方运行时依赖

## 环境要求

- Node.js 20 及以上，建议使用 Node.js 22 或更高版本
- 能访问兼容 OpenAI Chat Completions 接口的大模型服务

项目使用 ES Modules，因此 `package.json` 中已设置：

```json
{
  "type": "module"
}
```

## 安装

```bash
npm install
```

当前项目未声明第三方依赖，因此安装主要用于准备 npm 脚本环境。

## 配置

在项目根目录创建 `.env` 文件，并配置以下变量：

```dotenv
MODEL=你的模型名称
API_KEY=你的API密钥
API_BASE=https://你的模型服务地址/v1/chat/completions
```

| 环境变量 | 必填 | 说明 |
| --- | --- | --- |
| `MODEL` | 是 | 模型名称，例如服务商提供的模型 ID |
| `API_KEY` | 是 | 模型服务的 Bearer API Key |
| `API_BASE` | 是 | 完整的 Chat Completions 请求地址 |

> 请勿将真实的 API Key 提交到版本库。建议将 `.env` 添加到 `.gitignore`。

## 运行示例

执行项目示例：

```bash
npm test
```

该命令等价于：

```bash
node --env-file=.env --use-env-proxy index.js
```

示例程序会创建一个数学教师 Agent，并执行：

```text
what's eight plus thirteeen?
```

最终结果会以格式化 JSON 输出到终端。

## 项目结构

```text
aplex-agent/
├── AplexAgent.js  # Agent 核心实现及工具调用循环
├── index.js       # Agent 配置和示例调用
├── package.json   # 项目脚本与模块配置
├── .env           # 本地环境变量（不应提交）
└── README.md
```

## 使用方式

### 创建 Agent

```js
import { AplexAgent } from "./AplexAgent.js";

const agent = new AplexAgent(
  {
    model: process.env.MODEL,
    apiKey: process.env.API_KEY,
    apiBase: process.env.API_BASE
  },
  {
    instruction: "你是一名乐于帮助学生的数学老师",
    description: "数学教学 Agent",
    tools: {}
  }
);

const answer = await agent.llmCall("勾股定理是什么？");
console.log(answer);
```

构造函数会校验模型配置、提示词、描述和工具对象。若配置不完整，将抛出异常。

### 添加工具

工具在 Agent 配置中以对象形式注册：

```js
tools: {
  add: {
    name: "addition",
    description: "add two numbers",
    parameters: {
      a: {
        type: "number",
        description: "first number"
      },
      b: {
        type: "number",
        description: "second number"
      }
    },
    implementation: ({ a, b }) => a + b
  }
}
```

工具调用需要模型返回以下形式的 JSON：

```json
{
  "user": "8加13是多少",
  "done": false,
  "result": null,
  "tool_call": {
    "name": "add",
    "args": {
      "a": 8,
      "b": 13
    }
  }
}
```

工具执行后，Agent 会把工具名称、参数和执行结果组合进新的用户提示，再次请求大模型，直到模型返回 `done: true`。

## 内置示例工具

| 配置键 | 工具名称 | 参数 | 功能 |
| --- | --- | --- | --- |
| `add_two_fucking_numbers` | `addition` | `a`, `b` | 两数相加 |
| `subtract` | `subtraction` | `a`, `b` | 两数相减 |
| `multiply` | `multiplication` | `a`, `b` | 两数相乘 |
| `divide` | `division` | `a`, `b` | 两数相除 |
| `hello` | `hello` | `name` | 返回问候语 |

## 返回格式

`llmCall()` 在任务完成时直接返回 `result` 字段：

```js
const answer = await agent.llmCall("1加2等于几");
```

可能的错误会作为对象返回：

```json
{
  "error": "错误信息"
}
```

常见情况包括：

- 模型响应不是合法 JSON
- 模型未返回 `choices`
- 模型接口不可访问或鉴权失败
- 工具参数缺失或工具实现抛出异常
