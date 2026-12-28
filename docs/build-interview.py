"""Build the Folio interview guide with ReportLab."""
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle

root = Path(__file__).resolve().parents[1]
dest = root / "output/pdf/folio-interview-guide.pdf"
dest.parent.mkdir(parents=True, exist_ok=True)
ink = colors.HexColor("#211932")
accent = colors.HexColor("#6243AE")
soft = colors.HexColor("#EDE7FA")
styles = dict(
    title=ParagraphStyle("Title", fontName="Helvetica-Bold", fontSize=32, leading=35, spaceAfter=15, textColor=ink),
    label=ParagraphStyle("Label", fontName="Helvetica-Bold", fontSize=9, leading=13, spaceAfter=11, textColor=accent),
    sub=ParagraphStyle("Sub", fontName="Helvetica-Bold", fontSize=15, leading=19, spaceBefore=12, spaceAfter=5, textColor=ink),
    body=ParagraphStyle("Body", fontName="Helvetica", fontSize=11.2, leading=16.8, spaceAfter=9, textColor=ink),
)
story = []
def add(text, style="body"):
    story.append(Paragraph(text, styles[style]))
def page(kicker, heading):
    if story:
        story.append(PageBreak())
    add(kicker.upper(), "label")
    add(heading, "title")
def sub(heading, text):
    add(heading, "sub")
    add(text)
def table(rows, widths):
    item = Table(rows, colWidths=widths)
    item.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,0),ink), ("TEXTCOLOR",(0,0),(-1,0),colors.white),
        ("FONTNAME",(0,0),(-1,0),"Helvetica-Bold"), ("FONTSIZE",(0,0),(-1,-1),10),
        ("ROWBACKGROUNDS",(0,1),(-1,-1),[soft,colors.white]),
        ("TOPPADDING",(0,0),(-1,-1),9), ("BOTTOMPADDING",(0,0),(-1,-1),9),
    ]))
    story.extend([item, Spacer(1, 9)])

page("Folio / Gen AI and Quantum AI Club", "Interview field guide")
add('<link color="#6243AE" href="https://folio-study-guide-ai.onrender.com/">Open the live app</link> &nbsp; / &nbsp; <link color="#6243AE" href="https://github.com/ankith2409-web/genai">View the repository</link>')
sub("Problem 047", "Turn a short lesson into a diagram, timeline, or organized summary. Show it next to the source and demonstrate one edit. The use case is a student who has a long handout and only a few minutes to revise.")
sub("What we built", "Folio produces a guide from pasted lesson text and links each idea back to the exact original passage. The same idea supplies the diagram, timeline, summary, practice card, and export. The student can change the note and listen to it.")
sub("Thirty-second answer", "Gemini proposes short notes and cites a passage ID. The server validates the reference, DeBERTa checks whether the passage supports the claim, and a quantity guard checks that numbers belong to the intended groups. If the checks fail, the app shows the exact original wording. Students can inspect and edit the result.")
sub("Where it differs", "A simple summarizer produces condensed text, a diagram editor helps draw relationships, and flashcards support recall. Folio brings these tasks into a single workflow around source offsets, an editable guide, and visible evidence checks. This is a comparison of approaches, not a claim that other products lack these features.")
sub("How we built it", "We first implemented local extraction and source mapping, then added shared study views and edits. Next came structured generation, independent NLI, model testing, audio, and the quantity regression. The final redesign gives the visual guide and original lesson separate panes.")

page("Architecture / Data flow", "From lesson to study guide")
table([["Stage", "Responsibility"], ["Browser and engine.js", "Preserve the lesson and select passages for local mode."], ["Server and Gemini", "Index passages and generate structured note proposals."], ["ai.js validation", "Check passage ID, exact quoted term and note length."], ["nli.js and quantities.js", "Check entailment, contradiction and quantity context."], ["Guide state", "Share note, name and offsets across all study views."], ["Speech route", "Narrate the selected note with Fish Audio."]], [155,353])
sub("Evidence and editing", "Each idea includes character offsets into the original text. Selection highlights the cited wording, and source navigation returns to it. Editing changes the study note and labels it Edited. Undo restores the previous version.")
sub("Failure path", "A weak or ambiguous claim falls back to the original passage. If the hosted generator fails, the form keeps the lesson available for local generation. If speech fails, the browser tries its local speech voice.")
sub("Deployment", "Render serves the UI and APIs on one origin. Provider credentials stay server-side. The public site has no access code. A process budget and concurrency cap protect the public endpoints. Saved guides live in browser storage.")

page("Evaluation / Model choice", "Why DeBERTa")
add("We used the same 40 claims across ten English lessons to compare quantized MobileBERT MNLI and DeBERTa v3 Small NLI. We measured the decision the app actually makes: keep the generated wording or fall back to its source.")
table([["Earlier acceptance policy", "MobileBERT", "DeBERTa"], ["Correct decisions", "30 / 40", "33 / 40"], ["Supported paraphrases kept", "11 / 20", "14 / 20"], ["Contradictions accepted", "1 / 10", "1 / 10"], ["Unsupported additions accepted", "0 / 10", "0 / 10"], ["Warm local median, live settings", "13.9 ms", "106.2 ms"]], [298,105,105])
sub("Reason for the choice", "DeBERTa kept three more supported claims with the same observed false-accept count. That accuracy tradeoff mattered more than per-note speed for this study workflow. The result supports our choice on this benchmark, not a universal model ranking.")
sub("Why not use text overlap?", "A word-overlap baseline accepted a changed year and a reversed negation because most other tokens matched. NLI compares the meaning of a passage and a claim, but it can still make mistakes.")
sub("Why two separate model roles?", "Gemini generates a structured guide. DeBERTa independently checks each proposal against evidence. These are pretrained models. The system design, verification rules and evaluation fixtures are the project contributions.")

page("Failure analysis / Quantity attribution", "The right number, wrong group")
add("Source: Eight seedlings were placed by a window and four were placed in shade. Wrong claim: Eight seedlings were placed in shade.")
sub("What failed", "The original check found eight in the passage and treated that as enough quantitative evidence. DeBERTa could accept the incorrect assignment even though the full claim contradicted the lesson.")
sub("What changed", "The new guard normalizes supported number words and units, scopes values to sentences and coordinated clauses, and looks for distinguishing context around a value. Ambiguous paraphrases fall back to the source. The numeric check complements NLI.")
table([["English test suite", "Claims", "Previous correct", "Updated correct"],
       ["Original 10 lessons", "40", "33", "34"], ["16 development lessons", "64", "55", "58"],
       ["10 separate holdout lessons", "40", "37", "38"], ["Total", "144", "125", "130"]], [218,62,114,114])
sub("What the results mean", "The updated policy rejected the three contradictions previously accepted across these 144 decisions. Old and new rules use the same DeBERTa scores. The holdout has no old false accepts, so its improvement comes from retaining one more supported claim.")
sub("What the results cannot show", "The samples are authored English stress tests. The guard handles a subset of quantity expressions and lexical context. Complex unit conversions, coreference and tables need separate handling. A source that is wrong can still support a wrong note.")

page("Interview rehearsal", "A five-minute demonstration")
sub("01 / Start with the assignment", "Select Condensation in the water-cycle diagram and show the matching original passage. Edit the explanation to “Water vapor cools into tiny liquid droplets.” Switch to Summary to demonstrate that the edit carried through.")
sub("02 / Generate from unfamiliar text", "Paste a short lesson that the app has never seen. Include two groups with different values. Generate a guide and click a concept to check its source. Show the Source checked label and explain the Original wording fallback.")
sub("03 / Explain the engineering decision", "Present the old seedling failure and the old-to-new accuracy table. Explain why the independent checker and the context rule solve different parts of the problem.")
sub("04 / Finish with study actions", "Open Practice, reveal a card, and use Listen to play its explanation. Export the guide and point out that local mode is available if the provider fails.")
sub("What to say if asked about quantum", "The club assignment is to build a visual study tool. Folio can process a lesson about quantum computing, while its models run on ordinary CPU infrastructure.")
sub("What to build next", "Collect independently labeled examples, expand to more languages and long lessons, add explicit relation extraction for difficult quantities, and monitor false accepts and fallback rates before changing thresholds.")
add('<link color="#6243AE" href="https://github.com/ankith2409-web/genai/blob/main/docs/ARCHITECTURE.md">Architecture</link> &nbsp; / &nbsp; <link color="#6243AE" href="https://github.com/ankith2409-web/genai/blob/main/docs/NLI-BENCHMARK.md">Model comparison</link>')

def footer(canvas, doc):
    canvas.setFillColor(accent)
    canvas.rect(0, 781, 612, 11, fill=1, stroke=0)
    canvas.setFont("Helvetica", 9)
    canvas.drawString(52, 29, "FOLIO / INTERVIEW FIELD GUIDE")
    canvas.drawRightString(560, 29, str(doc.page))
doc = SimpleDocTemplate(str(dest), pagesize=(612,792), leftMargin=52, rightMargin=52, topMargin=50, bottomMargin=47,
                        title="Folio Interview Field Guide", author="Folio")
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print(dest)
