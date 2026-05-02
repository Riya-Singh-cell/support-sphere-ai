import os
from dotenv import load_dotenv

load_dotenv()                           # loads backend/.env before anything else

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .rag import retrieve, generate_answer

app = FastAPI(title="SupportSphere AI", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {"message": "SupportSphere AI Backend Running 🚀 (RAG + LLM)"}


@app.get("/ask")
def ask(query: str):
    if not query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    tickets = retrieve(query)

    retrieved_tickets = [
        {
            "issue": row["issue"],
            "resolution": row["resolution"],
            "category": row["category"],
        }
        for _, row in tickets.iterrows()
    ]

    final_answer = generate_answer(query, tickets)

    return {
        "final_answer": final_answer,
        "retrieved_tickets": retrieved_tickets,
    }