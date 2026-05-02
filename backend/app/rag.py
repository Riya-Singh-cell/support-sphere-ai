from .embeddings import model, index, df


def retrieve(query: str):
    """Return the top-3 most similar tickets for a given query."""
    q_emb = model.encode([query])
    _, I = index.search(q_emb, k=3)
    return df.iloc[I[0]]


def generate_answer(query: str, tickets) -> str:
    """Return relevant solutions directly (no LLM)."""

    rows = tickets.to_dict(orient="records")

    if not rows:
        return "No relevant tickets found. Please contact support."

    best = rows[0]

    return f"""
Best Match:

Issue: {best['issue']}
Solution: {best['resolution']}
""".strip()