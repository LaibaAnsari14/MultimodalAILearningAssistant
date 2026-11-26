from vector_db import search_chunks

document_id = "485a0daa-b0e6-477f-a98b-15d255a40899"

question = input("Enter your question: ")

results = search_chunks(
    question,
    top_k=3,
    document_id=document_id
)

print("\n===== SEARCH RESULTS =====")

for i, result in enumerate(results, start=1):

    print(f"\nResult {i}")
    print("Topic:", result["metadata"]["topic"])
    print("Pages:", result["metadata"]["start_page"],
          "-", result["metadata"]["end_page"])
    print("Distance:", result["distance"])
    print("Content:")
    print(result["content"])