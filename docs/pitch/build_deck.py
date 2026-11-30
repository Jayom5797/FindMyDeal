"""Builds the FindMyDeal pitch deck (16:9) with python-pptx.  Run:  python docs/pitch/build_deck.py
Every number is from the project or a cited source; proposals are labelled as proposals."""
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Inches, Pt

ROOT = Path(__file__).resolve().parents[2]
LOGO = ROOT / "frontend" / "src" / "assets" / "brand" / "logo.png"
OUT = Path(__file__).resolve().parent / "FindMyDeal-pitch.pptx"
APP_URL = "https://d3660o5qh6258o.cloudfront.net"

NAVY = RGBColor(0x00, 0x29, 0x70)
NAVY_DEEP = RGBColor(0x00, 0x1A, 0x46)
SKY = RGBColor(0x00, 0xBA, 0xF2)
SKY_BG = RGBColor(0xE6, 0xF8, 0xFE)
INK = RGBColor(0x10, 0x10, 0x10)
MUTED = RGBColor(0x5C, 0x63, 0x70)
LINE = RGBColor(0xE4, 0xE9, 0xF0)
BG = RGBColor(0xF5, 0xF7, 0xFB)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
OK = RGBColor(0x0F, 0x6B, 0x3A)
OK_BG = RGBColor(0xE3, 0xF5, 0xEA)
BAD = RGBColor(0xB4, 0x23, 0x18)
BAD_BG = RGBColor(0xFD, 0xEC, 0xEA)
FONT = "Segoe UI"

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
W, H = prs.slide_width, prs.slide_height
BLANK = prs.slide_layouts[6]


def text(slide, x, y, w, h, runs, size=18, color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=1.1):
    """runs: str, or list of paragraphs; a paragraph is str or list of (text, {bold,color,size}) runs."""
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.05)
    paras = runs if isinstance(runs, list) else [runs]
    for i, p in enumerate(paras):
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        para.alignment = align
        para.line_spacing = spacing
        for t, o in ([(p, {})] if isinstance(p, str) else p):
            r = para.add_run()
            r.text = t
            r.font.name = FONT
            r.font.size = Pt(o.get("size", size))
            r.font.bold = o.get("bold", bold)
            r.font.color.rgb = o.get("color", color)
    return tb


def box(slide, x, y, w, h, fill=WHITE, line=LINE, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.08):
    s = slide.shapes.add_shape(shape, x, y, w, h)
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    if line is None:
        s.line.fill.background()
    else:
        s.line.color.rgb = line
        s.line.width = Pt(1)
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = radius
    s.shadow.inherit = False
    return s


def bullets(slide, x, y, w, h, items, size=17, color=INK, dot=SKY, gap=10):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    for i, it in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(gap)
        p.line_spacing = 1.1
        r = p.add_run()
        r.text = "●  "
        r.font.size = Pt(size - 6)
        r.font.color.rgb = dot
        r.font.name = FONT
        for t, o in ([(it, {})] if isinstance(it, str) else it):
            rr = p.add_run()
            rr.text = t
            rr.font.name = FONT
            rr.font.size = Pt(o.get("size", size))
            rr.font.bold = o.get("bold", False)
            rr.font.color.rgb = o.get("color", color)
    return tb


def base(title, kicker=None, notes=None, n=None):
    s = prs.slides.add_slide(BLANK)
    bg = s.background.fill
    bg.solid()
    bg.fore_color.rgb = BG
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(0.18), H)
    bar.fill.solid()
    bar.fill.fore_color.rgb = SKY
    bar.line.fill.background()
    if kicker:
        text(s, Inches(0.7), Inches(0.42), Inches(10), Inches(0.4), kicker.upper(), size=13, color=SKY, bold=True)
    text(s, Inches(0.7), Inches(0.75), Inches(10.6), Inches(0.9), title, size=30, color=NAVY, bold=True)
    s.shapes.add_picture(str(LOGO), W - Inches(1.55), Inches(0.35), height=Inches(0.62))
    if n:
        text(s, W - Inches(1.2), H - Inches(0.5), Inches(0.9), Inches(0.3), str(n), size=11, color=MUTED, align=PP_ALIGN.RIGHT)
    text(s, Inches(0.7), H - Inches(0.5), Inches(8), Inches(0.3), "FindMyDeal · voice-first AI procurement for Indian small businesses", size=11, color=MUTED)
    if notes:
        s.notes_slide.notes_text_frame.text = notes
    return s


def card(s, x, y, w, h, title, body, accent=SKY, title_size=19, body_size=15, fill=WHITE):
    box(s, x, y, w, h, fill=fill)
    strip = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, y + Inches(0.18), Inches(0.07), Inches(0.5))
    strip.fill.solid()
    strip.fill.fore_color.rgb = accent
    strip.line.fill.background()
    text(s, x + Inches(0.25), y + Inches(0.15), w - Inches(0.4), Inches(0.6), title, size=title_size, color=NAVY, bold=True)
    if isinstance(body, list):
        bullets(s, x + Inches(0.2), y + Inches(0.75), w - Inches(0.35), h - Inches(0.85), body, size=body_size, gap=6)
    else:
        text(s, x + Inches(0.25), y + Inches(0.75), w - Inches(0.45), h - Inches(0.85), body, size=body_size, color=INK)


# 1. Title ---------------------------------------------------------------------------------
s = prs.slides.add_slide(BLANK)
s.background.fill.solid()
s.background.fill.fore_color.rgb = WHITE
panel = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(8.2), 0, W - Inches(8.2), H)
panel.fill.solid()
panel.fill.fore_color.rgb = NAVY
panel.line.fill.background()
s.shapes.add_picture(str(LOGO), Inches(0.8), Inches(0.9), height=Inches(2.0))
text(s, Inches(0.8), Inches(3.25), Inches(7.2), Inches(1.3), "Your AI buying agent for India's small businesses", size=36, color=NAVY, bold=True, spacing=1.0)
text(s, Inches(0.8), Inches(4.75), Inches(7.0), Inches(1.2),
     "Speak what you need in Hindi, Marathi or Hinglish. FindMyDeal researches the specs, finds dealers, gets quotes on WhatsApp and by phone, negotiates within your limits and closes the deal. You approve every step.",
     size=17, color=MUTED)
text(s, Inches(0.8), Inches(6.2), Inches(7.2), Inches(0.4), [[("Wisper x Scaler Hackathon", {"bold": True, "color": NAVY}), (" · DeadCode Labs", {"color": MUTED})]], size=16)
text(s, Inches(0.8), Inches(6.7), Inches(7), Inches(0.4), [[("Live: ", {"bold": True, "color": NAVY}), (APP_URL, {"color": SKY})]], size=14)
steps = ["Speak the request", "Specs researched", "Dealers found", "Quotes by WhatsApp and calls", "Best landed cost", "e-Agreement + UPI advance", "Tamper-evident record"]
for i, t in enumerate(steps):
    y = Inches(0.95) + i * Inches(0.82)
    c = s.shapes.add_shape(MSO_SHAPE.OVAL, Inches(8.85), y, Inches(0.5), Inches(0.5))
    c.fill.solid()
    c.fill.fore_color.rgb = SKY
    c.line.fill.background()
    text(s, Inches(8.85), y, Inches(0.5), Inches(0.5), str(i + 1), size=15, color=NAVY_DEEP, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, Inches(9.55), y, Inches(3.6), Inches(0.5), t, size=17, color=WHITE, anchor=MSO_ANCHOR.MIDDLE)
s.notes_slide.notes_text_frame.text = "FindMyDeal is a voice-first procurement agent. The owner speaks once; agents do the legwork; the owner stays in control of every outgoing step and every rupee."

# 2. Problem -------------------------------------------------------------------------------
s = base("Buying 300 hinges still means calling dealers one by one", "The problem", n=2, notes=(
    "Walk through a fabrication shop owner buying hinges and handles for 100 safety doors. "
    "This is the workflow we observed and designed for; we do not claim survey numbers here."))
card(s, Inches(0.7), Inches(1.9), Inches(3.85), Inches(4.6), "Calls, one by one", [
    "The owner phones several dealers between jobs",
    "Each call repeats the same questions: stock, rate, GST, transport, delivery",
    "Prices drop only for buyers who push back",
])
card(s, Inches(4.75), Inches(1.9), Inches(3.85), Inches(4.6), "Hidden costs", [
    "Quotes mix rates with and without GST",
    "Transport is \"extra\" and decided later",
    "Wrong grade or size arrives because the spec was never written down",
], accent=BAD)
card(s, Inches(8.8), Inches(1.9), Inches(3.85), Inches(4.6), "No record", [
    "Terms live in call memory and scattered WhatsApp chats",
    "No written agreement before paying an advance",
    "Disputes come down to \"you said\" against \"I said\"",
], accent=NAVY)

# 3. Market --------------------------------------------------------------------------------
s = base("The buyer: India's micro enterprises", "Who it is for", n=3, notes=(
    "Numbers from the Ministry of MSME Udyam dashboard, as on 25 Nov 2026. Registrations include the Udyam Assist Platform."))
stats = [("10.2 crore", "MSMEs registered\n(Udyam + Udyam Assist)"), ("99%", "of them micro enterprises\n(10.16 crore)"),
         ("2.0 crore", "in manufacturing"), ("4.2 crore", "in trading")]
for i, (big, small) in enumerate(stats):
    x = Inches(0.7) + i * Inches(3.05)
    box(s, x, Inches(1.95), Inches(2.85), Inches(2.25))
    text(s, x, Inches(2.15), Inches(2.85), Inches(0.9), big, size=40, color=NAVY, bold=True, align=PP_ALIGN.CENTER)
    text(s, x + Inches(0.15), Inches(3.1), Inches(2.55), Inches(1.0), small, size=15, color=MUTED, align=PP_ALIGN.CENTER)
text(s, Inches(0.7), Inches(4.35), Inches(12), Inches(0.35), "Source: Ministry of MSME, Udyam Registration dashboard (dashboard.msme.gov.in), as on 25-11-2026.", size=12, color=MUTED)
box(s, Inches(0.7), Inches(4.95), Inches(11.95), Inches(1.6), fill=SKY_BG, line=None)
bullets(s, Inches(1.0), Inches(5.12), Inches(11.4), Inches(1.4), [
    [("Who we serve first: ", {"bold": True, "color": NAVY}), ("fabricators, workshops and contractors who buy hardware, fittings, cable and building material in small, repeated lots.", {})],
    [("How they work: ", {"bold": True, "color": NAVY}), ("by voice, in their own language, on WhatsApp and phone calls, not on procurement portals.", {})],
], size=16, gap=6)

# 4. Solution ------------------------------------------------------------------------------
s = base("Speak once. Agents do the legwork. You decide.", "The solution", n=4, notes=(
    "Three ideas: voice in the buyer's language, agents that talk to dealers, and a buyer who approves every commitment."))
cols = [
    ("Speak", SKY, ["Hindi, Marathi, English or Hinglish (Sarvam speech-to-text)",
                    "\"100 safety doors ke liye hinges aur handles chahiye\"",
                    "Old bill or a photo fills in the specs"]),
    ("Agents act", NAVY, ["Researches which specs matter, with sources",
                          "Finds dealers on the map, the web and a merchant directory",
                          "AI WhatsApp chat and AI calls collect quotes and the best price",
                          "Counter-offers within your limits"]),
    ("You decide", OK, ["Landed cost compared: GST, freight, delivery, spec match",
                        "You approve the deal; the dealer accepts by OTP",
                        "UPI advance link straight to the dealer",
                        "Every step kept in a tamper-evident record"]),
]
for i, (t, col, items) in enumerate(cols):
    card(s, Inches(0.7) + i * Inches(4.05), Inches(1.9), Inches(3.85), Inches(4.65), t, items, accent=col, title_size=22)

# 5. Flow ----------------------------------------------------------------------------------
s = base("Seven steps from a spoken request to a signed deal", "How it works", n=5, notes="This is the app's actual step bar. Each step has a screen; nothing leaves the app without the buyer's action for that step.")
flow = [("1", "Request", "Voice in your language; items and quantities read out"),
        ("2", "Specs", "Web research with sources; bill or photo; questions one at a time"),
        ("3", "Dealers", "OpenStreetMap, web listings, merchant directory; WhatsApp check"),
        ("4", "Quotes", "AI WhatsApp chat, AI calls, written confirmation"),
        ("5", "Compare", "Landed cost with GST and freight; spec mismatches excluded"),
        ("6", "Close", "e-Agreement accepted by dealer OTP; UPI advance link"),
        ("7", "Record", "Hash-chained ledger with every message, call and file")]
cw = Inches(1.78)
for i, (num, t, d) in enumerate(flow):
    x = Inches(0.55) + i * (cw + Inches(0.02))
    ch = s.shapes.add_shape(MSO_SHAPE.CHEVRON if i else MSO_SHAPE.PENTAGON, x, Inches(2.0), cw, Inches(0.95))
    ch.fill.solid()
    ch.fill.fore_color.rgb = NAVY if i % 2 == 0 else SKY
    ch.line.fill.background()
    text(s, x + Inches(0.25), Inches(2.0), cw - Inches(0.45), Inches(0.95), [[(num + "  ", {"bold": True}), (t, {"bold": True})]], size=13,
         color=WHITE if i % 2 == 0 else NAVY_DEEP, anchor=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER)
    box(s, x + Inches(0.05), Inches(3.2), cw - Inches(0.12), Inches(2.1))
    text(s, x + Inches(0.15), Inches(3.32), cw - Inches(0.3), Inches(1.9), d, size=13, color=INK)
box(s, Inches(0.7), Inches(5.6), Inches(11.95), Inches(0.95), fill=SKY_BG, line=None)
text(s, Inches(0.95), Inches(5.6), Inches(11.5), Inches(0.95),
     [[("Buyer in control: ", {"bold": True, "color": NAVY}), ("quote requests, AI chats, AI calls, counter-offers, the agreement and the payment link each need the buyer's explicit action.", {})]],
     size=16, anchor=MSO_ANCHOR.MIDDLE)

# 6. Agents --------------------------------------------------------------------------------
s = base("Two AI agents that talk to dealers", "AI agents", n=6, notes=(
    "The calling agent runs on OmniDimension voice agents; the chat agent runs on the buyer's own WhatsApp. "
    "In both, code decides the numbers; the AI only listens, reads and words the messages."))
card(s, Inches(0.7), Inches(1.9), Inches(5.9), Inches(4.65), "AI calling agent", [
    "Opens by saying it is an AI calling for the buyer and that the call is recorded",
    "Asks which language the dealer prefers: Hindi, Marathi or English",
    "Asks stock, price per unit, GST, MOQ, transport, delivery, payment",
    "Asks once: \"Is this your best price?\"",
    "Asks where goods are dispatched from, for freight",
    "Transcript becomes a quote; the dealer confirms it in writing",
], title_size=21)
card(s, Inches(6.75), Inches(1.9), Inches(5.9), Inches(4.65), "AI WhatsApp chat agent", [
    "Started per dealer by the buyer, on the buyer's own WhatsApp",
    "Reads every reply, text, photo or PDF quote",
    "Asks for missing terms, then the best price once",
    "Sends counter-offers at the buyer's target (max 2 rounds)",
    "Never shares the walk-away price; never accepts an order",
    "Hands over to the buyer to approve",
], accent=NAVY, title_size=21)

# 7. Example -------------------------------------------------------------------------------
s = base("Example: 300 hinges + 100 handles, Vasai", "End to end", n=7, notes=(
    "Example purchase prepared for the demo in the live app (Om Fabrication). Totals include GST at 18% and freight, computed by the app's own code. "
    "We show a live AI call separately."))
rows = [("Dealer", "How", "Hinge", "Handle", "Freight", "Delivery", "Landed total", "Result"),
        ("Mahavir Steel Hardware, Bhiwandi", "AI call, then WhatsApp counter-offer", "₹50 → 48 → 46", "₹125 → 122 → 118", "₹600", "3 days", "₹30,916", "Recommended"),
        ("Shree Sai Hardware, Vasai", "WhatsApp quote", "₹52", "₹128", "Included", "4 days", "₹33,512", "Valid"),
        ("Patel Door Fittings, Vapi", "WhatsApp quote", "₹43", "₹112", "₹1,800", "10 days", "₹30,562", "Excluded: mild steel")]
widths = [2.45, 1.95, 1.4, 1.55, 0.9, 0.9, 1.25, 1.55]
tbl = s.shapes.add_table(len(rows), len(rows[0]), Inches(0.7), Inches(1.9), Inches(sum(widths)), Inches(2.6)).table
for j, wv in enumerate(widths):
    tbl.columns[j].width = Inches(wv)
for i, r in enumerate(rows):
    for j, v in enumerate(r):
        c = tbl.cell(i, j)
        c.text = v
        p = c.text_frame.paragraphs[0]
        p.runs[0].font.size = Pt(13 if i else 12)
        p.runs[0].font.name = FONT
        p.runs[0].font.bold = i == 0 or j in (0, 6)
        c.fill.solid()
        c.fill.fore_color.rgb = NAVY if i == 0 else (OK_BG if i == 1 else (BAD_BG if i == 3 else WHITE))
        p.runs[0].font.color.rgb = WHITE if i == 0 else (OK if (i == 1 and j == 7) else BAD if (i == 3 and j == 7) else INK)
        c.margin_left = c.margin_right = Inches(0.08)
stats = [("₹2,596", "less than the next valid quote"), ("2", "price drops: best-price question, then counter-offer"),
         ("1", "cheapest quote caught as the wrong material"), ("0", "orders placed without the buyer's approval")]
for i, (big, small) in enumerate(stats):
    x = Inches(0.7) + i * Inches(3.05)
    box(s, x, Inches(4.85), Inches(2.85), Inches(1.65), fill=SKY_BG, line=None)
    text(s, x, Inches(4.95), Inches(2.85), Inches(0.7), big, size=30, color=NAVY, bold=True, align=PP_ALIGN.CENTER)
    text(s, x + Inches(0.15), Inches(5.65), Inches(2.55), Inches(0.8), small, size=13, color=MUTED, align=PP_ALIGN.CENTER)

# 8. Trust ---------------------------------------------------------------------------------
s = base("Built so the AI cannot make up a deal", "Trust by design", n=8, notes=(
    "Rules enforced in code: the LLM only extracts and words; schema validation and verbatim grounding on every value; deterministic money; buyer approval for every outgoing step."))
items = [("AI reads, code decides", "Prices, GST, freight, totals, scores and counter-offers are computed by tested code, never by the model."),
         ("Every value has a source", "A price, delivery date or spec is kept only if it appears word for word in the dealer's message or call."),
         ("Unknown stays unknown", "A missing value is asked for again. It is never guessed or filled with a default."),
         ("Your limits stay private", "The walk-away price is never sent to a dealer, a call agent or a chat message."),
         ("You approve every step", "Quote requests, chats, calls, counter-offers, agreement and payment each need your action."),
         ("Tamper-evident record", "SHA-256 hash-chained ledger plus S3 Object Lock for every message, call transcript and file.")]
for i, (t, d) in enumerate(items):
    col, row = i % 3, i // 3
    card(s, Inches(0.7) + col * Inches(4.05), Inches(1.9) + row * Inches(2.35), Inches(3.85), Inches(2.15), t, d, accent=SKY if row == 0 else NAVY, title_size=18, body_size=14)

# 9. Tech ----------------------------------------------------------------------------------
s = base("Built on AWS, with free and open services", "Technology", n=9, notes=(
    "All infrastructure is CDK code in ap-south-1 (Mumbai), tagged, with a USD 60/month budget alarm and one command to destroy everything."))
layers = [("Buyer app", "React + Vite, phone-first, voice input, Cognito sign-in", SKY),
          ("API & logic", "AWS Lambda (Node 22) + API Gateway; TypeScript; Zod validation", NAVY),
          ("AI", "Amazon Bedrock (Nova Pro) for extraction · Sarvam speech-to-text · Tavily web research", SKY),
          ("Dealer channels", "WhatsApp gateway on EC2 (Baileys, buyer's own number) · OmniDimension AI voice agents", NAVY),
          ("Maps", "OpenStreetMap: Overpass shops, Nominatim places, OSRM road distance (no API key)", SKY),
          ("Data & audit", "DynamoDB event ledger (hash chain) · S3 Object Lock evidence · UPI deep links", NAVY)]
for i, (t, d, col) in enumerate(layers):
    y = Inches(1.85) + i * Inches(0.74)
    b = box(s, Inches(0.7), y, Inches(2.6), Inches(0.62), fill=col, line=None)
    text(s, Inches(0.7), y, Inches(2.6), Inches(0.62), t, size=16, color=WHITE if col == NAVY else NAVY_DEEP, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    box(s, Inches(3.4), y, Inches(9.25), Inches(0.62))
    text(s, Inches(3.6), y, Inches(9.0), Inches(0.62), d, size=15, anchor=MSO_ANCHOR.MIDDLE)
text(s, Inches(0.7), Inches(6.38), Inches(12), Inches(0.4),
     "Infrastructure as code (AWS CDK) · Mumbai region · USD 60/month budget alarm · one command tears everything down", size=14, color=MUTED)

# 10. Status -------------------------------------------------------------------------------
s = base("What works today, and what we have not done yet", "Status", n=10, notes=(
    "Be precise with judges: the example purchases are prepared; the live demo shows a real AI call and WhatsApp chat with a teammate as the dealer."))
card(s, Inches(0.7), Inches(1.9), Inches(5.9), Inches(4.65), "Working, live on AWS", [
    "All seven steps in the deployed app",
    "Real AI test call (teammate as the dealer): price cut from ₹16 to ₹11 per metre when asked for the best price",
    "WhatsApp linking by QR or pairing code; replies read automatically",
    "Web research, dealer discovery and OpenStreetMap freight distance",
    "158 automated tests: backend 115, infra 23, gateway 15, web 5",
], accent=OK, title_size=20)
card(s, Inches(6.75), Inches(1.9), Inches(5.9), Inches(4.65), "Not yet", [
    "No paying customers; demo purchases are prepared examples",
    "WhatsApp runs on an unofficial client: move to the WhatsApp Business API",
    "Legal review of the agreement and of automated calls (TRAI rules)",
    "Phone OTP sign-in needs DLT sender registration",
    "Voice accuracy benchmark on 20+ real clips",
], accent=BAD, title_size=20)

# 11. Business model -----------------------------------------------------------------------
s = base("Business model (proposal, to be tested with buyers)", "Business", n=11, notes="These are hypotheses we will test in pilots; no pricing has been validated yet.")
card(s, Inches(0.7), Inches(1.9), Inches(3.85), Inches(4.2), "Buyers", [
    "First purchases free",
    "Then a small fee per closed purchase, shown before approval",
    "Pricing to be tested in pilots",
], title_size=21)
card(s, Inches(4.75), Inches(1.9), Inches(3.85), Inches(4.2), "Dealers", [
    "Free to receive requests on WhatsApp and phone",
    "Optional verified listing in the merchant directory",
], accent=NAVY, title_size=21)
card(s, Inches(8.8), Inches(1.9), Inches(3.85), Inches(4.2), "Later", [
    "Payment collection with status tracking",
    "Working-capital credit using the deal record as proof of trade",
], accent=OK, title_size=21)
text(s, Inches(0.7), Inches(6.3), Inches(12), Inches(0.4), "Running cost today: free tiers and open services where possible, under a USD 60/month budget cap.", size=14, color=MUTED)

# 12. Roadmap + close ----------------------------------------------------------------------
s = base("Next: pilots with real workshops", "Roadmap", n=12, notes="Close with the live demo: a real AI call and a WhatsApp chat with a teammate acting as the dealer.")
road = [("Next 4 weeks", ["Pilot with 10 fabrication shops in Vasai-Virar and Mumbai", "WhatsApp Business API", "Voice benchmark in Hindi and Marathi"]),
        ("Next 3 months", ["More categories: electrical, plumbing, paint", "Dealer-side quick-reply page", "Payment status tracking"]),
        ("Next 6 months", ["Repeat orders from the deal record", "More Indian languages", "Credit partners"])]
for i, (t, items) in enumerate(road):
    card(s, Inches(0.7) + i * Inches(4.05), Inches(1.9), Inches(3.85), Inches(3.0), t, items, accent=[SKY, NAVY, OK][i], title_size=20)
box(s, Inches(0.7), Inches(5.15), Inches(11.95), Inches(1.4), fill=NAVY, line=None)
text(s, Inches(1.0), Inches(5.25), Inches(8.2), Inches(1.2),
     [[("Try it live: ", {"bold": True, "color": SKY}), (APP_URL, {"color": WHITE})], [("Run it: ", {"bold": True, "color": SKY}), ("docker compose up --build, then open localhost:3000", {"color": WHITE})],
      [("Team: ", {"bold": True, "color": SKY}), ("Om Singh · Utsav Singh · Vikas Tiwari", {"color": WHITE})]],
     size=18, anchor=MSO_ANCHOR.MIDDLE, spacing=1.3)
text(s, Inches(9.2), Inches(5.25), Inches(3.3), Inches(1.2), [[("Thank you", {"size": 34, "bold": True})], [("Wisper x Scaler Hackathon", {"size": 14, "color": SKY})]], size=34, color=WHITE, bold=True, align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)

prs.save(OUT)
print(f"saved {OUT} ({len(prs.slides)} slides)")
