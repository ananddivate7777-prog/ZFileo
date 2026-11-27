import pymupdf
import sys

print("=================================")
print("PYMUPDF TEXT EXTRACTION TEST")
print("=================================")

if len(sys.argv) < 2:
    print("Please provide PDF path.")
    sys.exit(1)

pdf_path = sys.argv[1]

doc = pymupdf.open(pdf_path)

print()
print("Total Pages:", len(doc))

for page_number, page in enumerate(doc, start=1):

    print()
    print(f"========== PAGE {page_number} ==========")

    text = page.get_text("text")

    if text.strip():
        print(text)
    else:
        print("[NO TEXT FOUND]")

print()
print("=================================")
print("TEST COMPLETED")
print("=================================")

doc.close()