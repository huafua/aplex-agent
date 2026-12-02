import { AplexAgent as AnotherAgent } from "../AplexAgent.js"

const mathTeacherAgent = new AnotherAgent({
    model: process.env.MODEL,
    apiKey: process.env.API_KEY,
    apiBase: process.env.API_BASE
}, {
    instruction: "你是一個優秀的數據老師，能夠以生動形象的語言回答學生的任何數學問題,please answer in English",
    description: "一名優秀的數學老師",
    tools: {
        add_two_fucking_numbers: {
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
            implementation: ({ a, b }) => {
                return a + b;
            }
        },
        subtract: {
            name: "subtraction",
            description: "subtract two numbers",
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
            implementation: ({ a, b }) => {
                return a - b;
            }
        },
        multiply: {
            name: "multiplication",
            description: "multiply two numbers",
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
            implementation: ({ a, b }) => {
                return a * b;
            }
        },
        divide: {
            name: "division",
            description: "divide two numbers",
            parameters: {
                a: {
                    type: "number",
                    description: "dividend"
                },
                b: {
                    type: "number",
                    description: "divisor"
                }
            },
            implementation: ({ a, b }) => {
                return a / b;
            }
        },
        hello: {
            name: "hello",
            description: "say hello to specified person",
            parameters: {
                name: {
                    type: "string",
                    description: "name of the person to greet"
                }
            },
            implementation: ({ name }) => {
                return `Hello, ${name}!`;
            }
        }
    }
});

const result = await mathTeacherAgent.llmCall("what's eight plus thirteeen?");

console.log(result);