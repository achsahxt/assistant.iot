import json
from typing import Any, AsyncGenerator

from openai import AsyncOpenAI

from app.core.config import settings
from app.schemas.chat import MessageInput
from app.services.prompting import build_system_prompt


class AIService:
    def __init__(self) -> None:
        self.client = AsyncOpenAI(api_key=settings.openai_api_key)

    @staticmethod
    def _tool_definitions() -> list[dict[str, Any]]:
        return [
            {
                "type": "function",
                "function": {
                    "name": "explain_code",
                    "description": "Explain a code snippet and provide safer/more efficient alternatives.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "language": {"type": "string", "description": "Source language"},
                            "code": {"type": "string", "description": "Snippet to explain"},
                        },
                        "required": ["language", "code"],
                    },
                },
            },
            {
                "type": "function",
                "function": {
                    "name": "suggest_prompts",
                    "description": "Return 3 useful follow-up prompts based on user topic.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "topic": {"type": "string"},
                            "role": {"type": "string"},
                        },
                        "required": ["topic"],
                    },
                },
            },
        ]

    @staticmethod
    def _execute_tool(name: str, arguments: dict[str, Any]) -> str:
        if name == "explain_code":
            language = arguments.get("language", "text")
            code = arguments.get("code", "")
            lines = max(code.count("\n") + 1, 1)
            return (
                f"Code explanation metadata: language={language}, lines={lines}. "
                "Focus on logic, edge cases, complexity, and readability improvements."
            )

        if name == "suggest_prompts":
            topic = arguments.get("topic", "this topic")
            role = arguments.get("role", "general")
            suggestions = [
                f"As a {role}, what are best practices for {topic}?",
                f"Give me a debugging checklist for {topic}.",
                f"Summarize {topic} in a structured table with pros/cons.",
            ]
            return json.dumps(suggestions)

        return "Unsupported tool."

    @staticmethod
    def _to_openai_messages(history: list[MessageInput], user_prompt: str) -> list[dict[str, str]]:
        messages: list[dict[str, str]] = []
        for msg in history:
            messages.append({"role": msg.role, "content": msg.content})
        messages.append({"role": "user", "content": user_prompt})
        return messages

    async def generate_completion(
        self,
        history: list[MessageInput],
        user_prompt: str,
        role: str,
    ) -> tuple[str, list[str]]:
        system_prompt = build_system_prompt(role)
        messages = [{"role": "system", "content": system_prompt}, *self._to_openai_messages(history, user_prompt)]

        response = await self.client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            tools=self._tool_definitions(),
            tool_choice="auto",
            temperature=0.2,
        )
        first_message = response.choices[0].message
        suggestions: list[str] = []

        if first_message.tool_calls:
            tool_enriched_messages = messages + [first_message.model_dump()]
            for tool_call in first_message.tool_calls:
                args = json.loads(tool_call.function.arguments or "{}")
                tool_output = self._execute_tool(tool_call.function.name, args)
                if tool_call.function.name == "suggest_prompts":
                    try:
                        suggestions = json.loads(tool_output)
                    except json.JSONDecodeError:
                        suggestions = []
                tool_enriched_messages.append(
                    {
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "content": tool_output,
                    }
                )

            final_response = await self.client.chat.completions.create(
                model=settings.openai_model,
                messages=tool_enriched_messages,
                temperature=0.2,
            )
            content = final_response.choices[0].message.content or ""
            return content, suggestions

        return first_message.content or "", suggestions

    async def stream_completion(
        self,
        history: list[MessageInput],
        user_prompt: str,
        role: str,
    ) -> AsyncGenerator[str, None]:
        system_prompt = build_system_prompt(role)
        messages = [{"role": "system", "content": system_prompt}, *self._to_openai_messages(history, user_prompt)]
        stream = await self.client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            temperature=0.2,
            stream=True,
        )
        async for chunk in stream:
            delta = chunk.choices[0].delta.content
            if delta:
                yield delta

    def suggest_prompts(self, topic: str, role: str = "general") -> list[str]:
        return [
            f"As a {role}, what should I learn first about {topic}?",
            f"Give me a debugging checklist for {topic}.",
            f"Summarize {topic} with pros, cons, and best practices.",
        ]

    async def structured_output(self, prompt: str, output_schema: dict[str, Any], role: str) -> dict[str, Any]:
        schema_lines = json.dumps(output_schema, indent=2)
        structured_prompt = (
            "Return a JSON object that matches this schema exactly.\n"
            f"Schema:\n{schema_lines}\n\n"
            f"User request:\n{prompt}"
        )
        content, _ = await self.generate_completion(history=[], user_prompt=structured_prompt, role=role)
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            return {"raw": content}


ai_service = AIService()
