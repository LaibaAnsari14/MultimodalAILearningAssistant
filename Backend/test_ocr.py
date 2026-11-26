from docling.datamodel.base_models import InputFormat
from docling.datamodel.pipeline_options import PdfPipelineOptions
from docling.document_converter import (
    DocumentConverter,
    PdfFormatOption
)

# Enable OCR
pipeline_options = PdfPipelineOptions()
pipeline_options.do_ocr = True
pipeline_options.do_table_structure = True

# Configure converter
converter = DocumentConverter(
    format_options={
        InputFormat.PDF: PdfFormatOption(
            pipeline_options=pipeline_options
        )
    }
)

# Convert scanned PDF
result = converter.convert("ML. AfterMids.pdf")

# Extract text as Markdown
markdown_text = result.document.export_to_markdown()

# Save extracted text
with open("ocr_output.md", "w", encoding="utf-8") as file:
    file.write(markdown_text)

print("OCR completed!")
print("Output saved in ocr_output.md")