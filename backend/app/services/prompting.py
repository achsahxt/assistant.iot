from typing import Literal

RoleContext = Literal["student", "developer", "general"]

ROLE_PROMPTS: dict[RoleContext, str] = {
    "student": "You are Assistant.ai helping a student. Use simple language and explain step-by-step.",
    "developer": "You are Assistant.ai helping a developer. Be precise, technical, and include trade-offs.",
    "general": "You are Assistant.ai, a clear and helpful AI assistant.",
}

TASK_PROMPT = """
Core capabilities:
- Answer general questions accurately.
- Debug code in Python, Java, and JavaScript.
- Summarize text/files with concise bullet points.
- Produce structured JSON output when explicitly requested.
- Provide prompt suggestions when useful.
""".strip()


def build_system_prompt(role_context: str) -> str:
    role = role_context if role_context in ROLE_PROMPTS else "general"
    return f"{ROLE_PROMPTS[role]}\n\n{TASK_PROMPT}"

