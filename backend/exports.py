"""Generate downloadable project documents from the current brief."""
from io import BytesIO
from xml.sax.saxutils import escape


def make_pdf(text):
    from reportlab.lib import colors
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer

    output = BytesIO()
    doc = SimpleDocTemplate(output, rightMargin=0.8*inch, leftMargin=0.8*inch,
                            topMargin=0.8*inch, bottomMargin=0.8*inch)
    body = ParagraphStyle("body", fontName="Helvetica", fontSize=10, leading=15,
                          textColor=colors.HexColor("#292820"), splitLongWords=True)
    heading = ParagraphStyle("heading", parent=body, fontName="Helvetica-Bold",
                             fontSize=13, leading=18, spaceBefore=10)
    story = []
    for line in text.splitlines():
        if not line.strip():
            story.append(Spacer(1, 7))
            continue
        safe = escape(line).replace("₹", "INR ").replace("•", "-").replace("—", "-").replace("’", "'")
        story.append(Paragraph(safe, heading if line.strip().isupper() else body))
    doc.build(story)
    return output.getvalue()


def make_docx(text):
    from docx import Document
    output = BytesIO()
    doc = Document()
    for line in text.splitlines():
        if line.strip().isupper():
            doc.add_heading(line, level=1)
        elif line.startswith("- "):
            doc.add_paragraph(line[2:], style="List Bullet")
        else:
            doc.add_paragraph(line)
    doc.save(output)
    return output.getvalue()
