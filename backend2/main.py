from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer

app = FastAPI()

# ✅ Allow frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================
# 🔥 ADD THIS PART (MISSING)
# =========================

# Load CSV (IMPORTANT: file is inside backend folder)
df = pd.read_csv("tickets.csv")

# Load embedding model
model = SentenceTransformer("all-MiniLM-L6-v2")

# Create embeddings
embeddings = model.encode(df["issue"].astype(str).tolist(), convert_to_numpy=True)
embeddings = np.array(embeddings, dtype=np.float32)

# =========================
# 🔥 YOUR API (FIXED)
# =========================

@app.get("/")
def home():
    return {"message": "API running"}

@app.get("/ask")
def ask(query: str):
    try:
        print("Query:", query)

        query_embedding = model.encode([query], convert_to_numpy=True)
        query_embedding = np.array(query_embedding, dtype=np.float32)

        # cosine similarity search
        if query_embedding.ndim == 1:
            query_embedding = query_embedding.reshape(1, -1)

        similarities = np.dot(embeddings, query_embedding.T).flatten()
        embedding_norms = np.linalg.norm(embeddings, axis=1)
        query_norm = np.linalg.norm(query_embedding)
        if query_norm == 0:
            query_norm = 1e-10
        cosine_scores = similarities / (embedding_norms * query_norm + 1e-10)

        top_indices = np.argsort(-cosine_scores)[:3]

        results = []

        for idx in top_indices:
            row = df.iloc[idx]

            results.append({
                "issue": str(row["issue"]),
                "resolution": str(row["resolution"]),
                "category": str(row["category"])
            })

        return {"results": results}

    except Exception as e:
        print("ERROR:", e)
        return {"error": str(e)}