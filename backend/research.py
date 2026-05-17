import os
import json
import uuid
import asyncio
from dotenv import load_dotenv
from groq import Groq
from tavily import TavilyClient
from fastapi import WebSocket
import models

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

client_groq = Groq(api_key=os.getenv("GROQ_API_KEY"))
client_tavily = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))


async def search_sources(query: str, max_results: int = 5) -> list[models.Source]:
    try:
        result = client_tavily.search(query=query, max_results=max_results)
        sources = []
        for i, item in enumerate(result.get("results", [])):
            sources.append(models.Source(
                id=i + 1,
                title=item.get("title", ""),
                url=item.get("url", ""),
                domain=item.get("url", "").split("//")[-1].split("/")[0] if item.get("url") else "",
                snippet=item.get("content", "")[:300],
                score=item.get("score", 0.5)
            ))
        return sources
    except Exception as e:
        return []


async def emit_sources(websocket: WebSocket, sources: list[models.Source]):
    for source in sources:
        await websocket.send_json({
            "type": "source",
            **source.model_dump()
        })
        await asyncio.sleep(0.15)


async def synthesize(websocket: WebSocket, query: str, sources: list[models.Source]):
    insight_id = str(uuid.uuid4())[:8]

    source_context = "\n\n".join([
        f"[{s.id}] {s.title}\nURL: {s.url}\nContent: {s.snippet}"
        for s in sources
    ])

    system_prompt = f"""You are Insight Forge, a sharp research synthesizer. Based ONLY on the provided sources, answer the user's question. If a source doesn't cover something, say so — do not hallucinate.

Format your response as structured insight blocks:
- Start with a 1-2 sentence overview
- Use bullet points for key facts
- Cite sources inline like [1], [2]
- End with a "What this means" section

--- SOURCES ---\n{source_context}"""

    try:
        await websocket.send_json({"type": "status", "status": "synthesizing", "insight_id": insight_id})

        stream = client_groq.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": query}
            ],
            stream=True,
            temperature=0.4,
            max_tokens=1024
        )

        full_text = ""
        for chunk in stream:
            token = chunk.choices[0].delta.content or ""
            if token:
                full_text += token
                await websocket.send_json({"type": "token", "text": token})
                await asyncio.sleep(0.01)

        await websocket.send_json({
            "type": "complete",
            "insight_id": insight_id,
            "query": query,
            "text": full_text
        })

    except Exception as e:
        await websocket.send_json({"type": "error", "message": str(e)})


async def run_research(websocket: WebSocket, query: str):
    await websocket.send_json({"type": "status", "status": "searching"})

    sources = await search_sources(query)
    await emit_sources(websocket, sources)
    await synthesize(websocket, query, sources)