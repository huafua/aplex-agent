/**
 * @typedef {object} ModelConfig 模型基礎配置
 * @property {string} ModelConfig.model 模型名稱
 * @property {string} ModelConfig.apiKey 密鑰
 * @property {string} ModelConfig.apiBase 大模型服務地址
 * 
 * @typedef {object} ParameterDefinition 參數定義
 * @property {string} ParameterDefinition.type 參數類型
 * @property {string} ParameterDefinition.description 參數描述
 * @typedef {{[paramName:string]: ParameterDefinition}} ParamtersDefinition 參數定義
 * 
 * @typedef {object} AgentBaseConfig 代理基礎配置
 * @property {string} AgentBaseConfig.name 代理名稱
 * @property {string} AgentBaseConfig.instruction 提示詞
 * @property {string} AgentBaseConfig.description 描述
 * @property {ToolsDefinition} AgentBaseConfig.tools 工具列表
 * 
 * @typedef {object} ToolDefinition 工具定義
 * @property {string} ToolDefinition.name 工具名稱
 * @property {string} ToolDefinition.description 工具描述
 * @property {ParamtersDefinition} ToolDefinition.parameters 工具參數
 * @property {(args:{[paramName:string]: any})} ToolDefinition.implementation 工具實現
 * @typedef {{[toolName:string]: ToolDefinition}} ToolsDefinition 工具定義
 */


/**
 * 代理類，用於調用大模型並管理工具
 * 提供對大模型的調用接口，並管理可用工具
 * 支持工具的加載與格式化，並提供對用戶指令的處理
 */
class AplexAgent {
	/**
	* @param {ModelConfig}  modelConfig 模型基礎配置
	* @param {AgentBaseConfig} agentConfig 代理配置
	*/
	constructor(modelConfig, agentConfig) {
		this.modelConfig = modelConfig;
		this.name = agentConfig.name;
		this.instruction = agentConfig.instruction;
		this.description = agentConfig.description;
		this.tools = agentConfig.tools;
		this.checkArgs();
	}

	/**
	 *  檢查構造函數參數的有效性
	 */
	checkArgs() {
		if (this.modelConfig.model === undefined || this.modelConfig.apiKey === undefined || this.modelConfig.apiBase === undefined) {
			throw new Error("Model configuration is incomplete, please check model, apiKey and apiBase");
		}

		if (!this.instruction || typeof this.instruction !== "string") {
			throw new Error("Instruction is missing or not a string");
		}
		if (!this.description || typeof this.description !== "string") {
			throw new Error("Description is missing or not a string");
		}
		// check tools it can be a empty array but must be an object with required fields
		if (!this.tools || typeof this.tools !== "object") {
			throw new Error("Tools are missing or not properly defined");
		}
	}

	/**
 * 加載單個工具定義，返回格式化的字符串
 * @param {string} name 工具名稱
 * @param {ToolDefinition} define 工具定義
 * @returns {string} 格式化的工具定義字符串
 */
	#loadToolDefinition(name, define) {
		if (!name || typeof name !== "string")
			throw new Error("Tool name is missing or not a string");
		if (!define || typeof define !== "object")
			throw new Error("Tool definition is missing or not an object");

		return `Tool Name: ${name}
Description: ${define.description}
Parameters: 
${Object.keys(define.parameters).map(paramName => {
			const param = define.parameters[paramName];
			return `    ${paramName}:${param.type} - ${param.description}`;
		}).join("\n")}
`
	}

	/**
	 * 加載多個工具定義，返回格式化的字符串
	 * @param {ToolsDefinition} tools 工具列表
	 * @returns {string} 格式化的工具定義字符串
	 */
	#loadToolDefinitions(tools) {
		if (!tools || Object.keys(tools).length === 0)
			return "";

		return Object.keys(tools).map(toolName => this.#loadToolDefinition(toolName, tools[toolName])).join("\n--------------------------------\n");
	}


	/**
	* 調用大模型
	* @param {string} userPrompt 用戶指令
	* @param {string} role 用戶角色
	*/
	async llmCall(userPrompt,role="user") {
		if (!userPrompt || typeof userPrompt !== "string")
			throw new Error("User prompt is missing or not a string");
		try {
			{console.log(`\x1b[90m${role}: ${userPrompt}\x1b[0m`);}
			const response = await fetch(this.modelConfig.apiBase, {
				method: "POST",
				headers: {
					"Authorization": `Bearer ${this.modelConfig.apiKey}`,
					"content-type": "application/json"
				},
				body: JSON.stringify({
					model: this.modelConfig.model,
					messages: [{
						role: "system",
						content: `
						supported tools: ${this.#loadToolDefinitions(this.tools)}
						you must respond in the format of json 
						{
							// user prompt
							user:<user_prompt:string>, 
							// whether the task is done
							done: <done:boolean>, 
							// the result must be only the result, make sure the result type is correct
							result:<result:object|int|string|boolean>, 
							// if any tool call needed, add tool_call else ignore this property
							tool_call:{ 
								name:<tool_name:string>,
								args:<tool_args:object>
							}
						}, call tool when needed`
					}, {
						role: "system",
						content: this.instruction
					}, {
						role: role,
						content: userPrompt
					}]
				})
			});

			let result = await response.json();
			if (result.choices && result.choices.length > 0) {
				result = JSON.parse(result.choices[0].message.content);
				if (result.tool_call) {
					for (let toolName in this.tools) {
						if (toolName !== result.tool_call.name) continue;
						console.log(`\x1b[90mCalling tool: ${toolName}\x1b[0m`)
						let fn_call_result = this.tools[toolName].implementation.call(this, result.tool_call.args);
						let r = await this.llmCall(`[User_Prompt]: ${userPrompt} -> [Tool_Call]: ${toolName}(${JSON.stringify(result.tool_call.args)}) = ${fn_call_result}`,"user");
						return r;
					}
				} else if (result.done) {
					//  處理最終結果，例如直接return出去			
					return result.result;
				}
			}
			return {error:"No message from LLM"};
		} catch (e) {
			console.log(`\x1b[31m${e}\x1b[0m`);
			return {error: e.message};
		}

	}
}

export { AplexAgent };
