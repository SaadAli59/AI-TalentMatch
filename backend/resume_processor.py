
from io import BytesIO
from pypdf import PdfReader
from docx import Document


def extract_text(file_bytes, filename):

    if filename.endswith(".pdf"):
        pdf = PdfReader(BytesIO(file_bytes))

        text = ""

        for page in pdf.pages:
            text += page.extract_text() or ""

        return text

    elif filename.endswith(".docx"):
        document = Document(BytesIO(file_bytes))

        text = ""

        for paragraph in document.paragraphs:
            text += paragraph.text + "\n"

        return text

    else:
        raise ValueError("Only PDF and DOCX files are supported.")
