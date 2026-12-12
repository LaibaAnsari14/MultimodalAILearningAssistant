import chromadb
from sentence_transformers import SentenceTransformer
from pathlib import Path

# --------------------------------------------------
# 1. Define paths
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

VECTOR_DB_PATH = BASE_DIR / "vector_database"

# --------------------------------------------------
# 2. Load embedding model locally
# --------------------------------------------------

embedding_model = SentenceTransformer(
    "all-MiniLM-L6-v2",
    local_files_only=True
)

# --------------------------------------------------
# 3. Initialize persistent ChromaDB
# --------------------------------------------------

chroma_client = chromadb.PersistentClient(
    path=str(VECTOR_DB_PATH)
)

# --------------------------------------------------
# 4. Create collection
# --------------------------------------------------

collection = chroma_client.get_or_create_collection(
    name="learning_documents"
)

# Chunks are embedded as "<section heading>" + newline + "<text>". The heading is often the
# only place the topic is named: a "Domains of AI" section is just a bare list
# (Game playing, Expert Systems, ...), so without the heading a question like
# "What are the domains of AI?" doesn't match it. The stored document stays the
# plain text; metadata embed_version marks chunks embedded this way.
EMBED_VERSION = 2


def _has_letters(text):
    return any(ch.isalpha() for ch in text or "")


def embedding_text(content, topic=""):
    """Text that gets embedded for a chunk: its section heading (if meaningful) + its content."""
    topic = (topic or "").strip()
    return f"{topic}\n{content}" if _has_letters(topic) else content


def _upgrade_embeddings(batch_size=256):
    """Re-embed material chunks stored before headings were included (runs once per chunk)."""
    got = collection.get(where={"material_id": {"$gte": 0}}, include=["documents", "metadatas"])
    stale = [
        (i, d, m) for i, d, m in zip(got["ids"], got["documents"], got["metadatas"])
        if (m or {}).get("embed_version") != EMBED_VERSION
    ]
    for start in range(0, len(stale), batch_size):
        part = stale[start:start + batch_size]
        texts = [embedding_text(d, m.get("topic")) for _, d, m in part]
        collection.update(
            ids=[i for i, _, _ in part],
            embeddings=embedding_model.encode(texts, show_progress_bar=False).tolist(),
            metadatas=[{**m, "embed_version": EMBED_VERSION} for _, _, m in part],
        )
    if stale:
        print(f"Re-embedded {len(stale)} chunks with their section headings.")


try:
    _upgrade_embeddings()
except Exception as exc:  # noqa: BLE001 - search still works with the old embeddings
    print(f"Could not upgrade chunk embeddings: {exc}")

print("Vector database initialized successfully!")

# --------------------------------------------------
# 5. Store chunks in ChromaDB
# --------------------------------------------------

def store_chunks(chunks, document_id, filename):

    if not chunks:
        print("No chunks available to store.")
        return 0

    # Extract text from chunks
    documents = [
        chunk["content"]
        for chunk in chunks
    ]

    # Generate embeddings
    embeddings = embedding_model.encode(
        documents,
        show_progress_bar=True
    )

    # Prepare IDs
    ids = [
        f"{document_id}_chunk_{i}"
        for i in range(len(chunks))
    ]

    # Prepare metadata
    metadatas = []

    for i, chunk in enumerate(chunks):

        metadata = {
            "document_id": document_id,
            "filename": filename,
            "topic": chunk["topic"],
            "start_page": chunk["start_page"],
            "end_page": chunk["end_page"],
            "chunk_index": i
        }

        metadatas.append(metadata)

    # Store in ChromaDB
    collection.add(
        ids=ids,
        documents=documents,
        embeddings=embeddings.tolist(),
        metadatas=metadatas
    )

    print(f"{len(chunks)} chunks stored successfully!")

    return len(chunks)

###########################################################################################
###########################################################################################
###########################################################################################
# --------------------------------------------------
# 6. Search chunks in ChromaDB
# --------------------------------------------------
def search_chunks(question, top_k=3, document_id=None):

    # Convert the user's question into an embedding
    query_embedding = embedding_model.encode([question])

    # Search the vector database
    results = collection.query(
        query_embeddings=query_embedding.tolist(),
        n_results=top_k,
        where={"document_id": document_id} if document_id else None
    )

    # Prepare the results
    retrieved_chunks = []

    for i in range(len(results["documents"][0])):

        chunk = {
            "content": results["documents"][0][i],
            "metadata": results["metadatas"][0][i],
            "distance": results["distances"][0][i]
        }

        retrieved_chunks.append(chunk)

    return retrieved_chunks


# --------------------------------------------------
# 7. Material-aware helpers (used by the app API)
#    Chunks are tagged with material/course ids so retrieval can be limited
#    to what a student is allowed to see.
# --------------------------------------------------

def store_material_chunks(material, chunks):
    """
    material: {material_id, vector_document_id, course_id, offered_id, allocation_id, filename}
    chunks:   [{content, topic, start_page, end_page}]
    Returns the list of vector ids (same order as chunks).
    """
    if not chunks:
        return []

    documents = [chunk["content"] for chunk in chunks]
    embeddings = embedding_model.encode(
        [embedding_text(chunk["content"], chunk.get("topic")) for chunk in chunks], show_progress_bar=False
    )
    ids = [f"{material['vector_document_id']}_chunk_{i}" for i in range(len(chunks))]

    metadatas = [
        {
            "document_id": material["vector_document_id"],
            "material_id": int(material["material_id"]),
            "course_id": int(material.get("course_id") or -1),
            "offered_id": int(material.get("offered_id") or -1),
            "allocation_id": int(material.get("allocation_id") or -1),
            "filename": material.get("filename") or "",
            "topic": chunk.get("topic") or "",
            "start_page": int(chunk.get("start_page") or 0),
            "end_page": int(chunk.get("end_page") or 0),
            "chunk_index": i,
            "embed_version": EMBED_VERSION,
        }
        for i, chunk in enumerate(chunks)
    ]

    collection.add(ids=ids, documents=documents, embeddings=embeddings.tolist(), metadatas=metadatas)
    return ids


def search_materials(question, material_ids, top_k=5):
    """Semantic search restricted to the given material ids."""
    if not material_ids:
        return []

    ids = [int(m) for m in material_ids]
    where = {"material_id": ids[0]} if len(ids) == 1 else {"material_id": {"$in": ids}}
    query_embedding = embedding_model.encode([question])
    results = collection.query(query_embeddings=query_embedding.tolist(), n_results=top_k, where=where)

    return [
        {
            "id": results["ids"][0][i],
            "content": results["documents"][0][i],
            "metadata": results["metadatas"][0][i],
            "distance": results["distances"][0][i],
        }
        for i in range(len(results["documents"][0]))
    ]


def update_chunk_pages(pages_by_id):
    """{vector id: (start_page, end_page)} -> stored in the chunks' metadata."""
    ids = list(pages_by_id)
    if not ids:
        return
    got = collection.get(ids=ids, include=["metadatas"])
    collection.update(
        ids=got["ids"],
        metadatas=[
            {**(m or {}), "start_page": int(pages_by_id[i][0]), "end_page": int(pages_by_id[i][1])}
            for i, m in zip(got["ids"], got["metadatas"])
        ],
    )


def delete_material_chunks(material_id):
    collection.delete(where={"material_id": int(material_id)})