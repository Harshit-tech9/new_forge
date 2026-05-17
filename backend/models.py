from pydantic import BaseModel, Field
from typing import Literal


class ResearchRequest(BaseModel):
    query: str = Field(..., min_length=1, description="The research question to investigate")
    depth: Literal["quick", "deep"] = "quick"


class Source(BaseModel):
    id: int
    title: str
    url: str
    domain: str
    snippet: str
    score: float = Field(..., ge=0.0, le=1.0)


class InsightNode(BaseModel):
    id: str
    query: str
    summary: str = ""
    sources: list[Source] = []
    parent_id: str | None = None