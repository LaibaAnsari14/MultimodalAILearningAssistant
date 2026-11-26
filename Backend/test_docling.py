
from docling.document_converter import DocumentConverter

# Initialize Docling
converter = DocumentConverter()

# Convert PDF
result = converter.convert("sample.pdf")

# Extract document as Markdown
markdown_text = result.document.export_to_markdown()

# Display extracted content
print("\n========== DOCLING OUTPUT ==========\n")
print(markdown_text)

# Save output for inspection
with open("docling_output.md", "w", encoding="utf-8") as file:
    file.write(markdown_text)

print("\nExtraction completed!")
print("Output saved in docling_output.md")
