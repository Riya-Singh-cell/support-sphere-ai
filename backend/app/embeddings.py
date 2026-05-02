from pathlib import Path
from sentence_transformers import SentenceTransformer
import pandas as pd
import faiss

BASE_DIR = Path(__file__).resolve().parent.parent
model = SentenceTransformer('all-MiniLM-L6-v2')

csv_path = BASE_DIR / 'data' / 'tickets.csv'
rows = []
with csv_path.open('r', encoding='utf-8') as f:
    header = next(f, None)
    for line in f:
        line = line.strip()
        if not line:
            continue
        first = line.find(',')
        last = line.rfind(',')
        if first == -1 or last == -1 or first == last:
            continue
        issue = line[:first].strip()
        resolution = line[first + 1:last].strip()
        category = line[last + 1 :].strip()
        rows.append({'issue': issue, 'resolution': resolution, 'category': category})

df = pd.DataFrame(rows)

texts = (df['issue'] + " " + df['resolution']).tolist()

embeddings = model.encode(texts)

index = faiss.IndexFlatL2(embeddings.shape[1])
index.add(embeddings)