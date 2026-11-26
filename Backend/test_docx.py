from docling.document_converter import DocumentConverter

print("Initializing Docling...")

# Initialize Docling
converter = DocumentConverter()

print("Converting DOCX file...")

# Convert DOCX
result = converter.convert("AI-WK-4-Lec-7-8 Asg-1.docx")

print("Extracting text...")

# Extract as Markdown
markdown_text = result.document.export_to_markdown()

# Save extracted content
with open("docx_output.md", "w", encoding="utf-8") as file:
    file.write(markdown_text)

print("DOCX extraction completed!")
print("Output saved in docx_output.md")