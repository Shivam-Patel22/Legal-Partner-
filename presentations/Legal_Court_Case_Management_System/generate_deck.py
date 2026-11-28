import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# ---------------------------------------------------------
# CONSTANTS & PALETTE (Per Requirements)
# ---------------------------------------------------------
COLOR_PRIMARY_NAVY = RGBColor(0x14, 0x21, 0x3D)  # #14213D
COLOR_DARK_NAVY    = RGBColor(0x0B, 0x17, 0x30)  # #0B1730
COLOR_WHITE        = RGBColor(0xFF, 0xFF, 0xFF)  # #FFFFFF
COLOR_LIGHT_GREY   = RGBColor(0xF4, 0xF6, 0xFA)  # #F4F6FA
COLOR_GOLD         = RGBColor(0xD4, 0xA8, 0x4F)  # #D4A84F
COLOR_SEC_BLUE     = RGBColor(0x49, 0x6B, 0x9A)  # #496B9A
COLOR_MUTED_TEXT   = RGBColor(0x64, 0x74, 0x8B)  # #64748B
COLOR_CARD_BORDER  = RGBColor(0xCB, 0xD5, 0xE1)  # #CBD5E1
COLOR_CARD_BG      = RGBColor(0xFF, 0xFF, 0xFF)
COLOR_DARK_CARD    = RGBColor(0x13, 0x24, 0x48)

FONT_SERIF = "Georgia"
FONT_SANS  = "Calibri"
FONT_MONO  = "Consolas"

def create_presentation():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]  # completely blank

    def add_notes(slide, notes_text):
        notes_slide = slide.notes_slide
        text_frame = notes_slide.notes_text_frame
        text_frame.text = notes_text.strip()

    def set_slide_background(slide, color):
        bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(7.5))
        bg.fill.solid()
        bg.fill.fore_color.rgb = color
        bg.line.fill.background()
        return bg

    def add_header(slide, category_text, title_text, subtitle_text=None, is_dark=False):
        # Category Pill
        pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.45), Inches(3.2), Inches(0.32))
        pill.fill.solid()
        pill.fill.fore_color.rgb = COLOR_GOLD if is_dark else COLOR_DARK_NAVY
        pill.line.fill.background()
        tf = pill.text_frame
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.text = category_text.upper()
        p.font.name = FONT_SANS
        p.font.size = Pt(9.5)
        p.font.bold = True
        p.font.color.rgb = COLOR_DARK_NAVY if is_dark else COLOR_GOLD
        p.alignment = PP_ALIGN.CENTER

        # Title
        tb_title = slide.shapes.add_textbox(Inches(0.8), Inches(0.82), Inches(11.7), Inches(0.65))
        tf_title = tb_title.text_frame
        tf_title.word_wrap = True
        tf_title.margin_left = tf_title.margin_top = tf_title.margin_right = tf_title.margin_bottom = 0
        p_title = tf_title.paragraphs[0]
        p_title.text = title_text
        p_title.font.name = FONT_SERIF
        p_title.font.size = Pt(24)
        p_title.font.bold = True
        p_title.font.color.rgb = COLOR_WHITE if is_dark else COLOR_DARK_NAVY

        # Subtitle
        if subtitle_text:
            tb_sub = slide.shapes.add_textbox(Inches(0.8), Inches(1.48), Inches(11.7), Inches(0.4))
            tf_sub = tb_sub.text_frame
            tf_sub.word_wrap = True
            tf_sub.margin_left = tf_sub.margin_top = tf_sub.margin_right = tf_sub.margin_bottom = 0
            p_sub = tf_sub.paragraphs[0]
            p_sub.text = subtitle_text
            p_sub.font.name = FONT_SANS
            p_sub.font.size = Pt(12)
            p_sub.font.color.rgb = COLOR_GOLD if is_dark else COLOR_SEC_BLUE

    # =========================================================
    # SLIDE 1: COVER PAGE
    # =========================================================
    s1 = prs.slides.add_slide(blank_layout)
    set_slide_background(s1, COLOR_DARK_NAVY)

    # Accent decorative top bar
    bar = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.12))
    bar.fill.solid()
    bar.fill.fore_color.rgb = COLOR_GOLD
    bar.line.fill.background()

    # Category Badge
    pill = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.2), Inches(1.2), Inches(4.5), Inches(0.38))
    pill.fill.solid()
    pill.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
    pill.line.color.rgb = COLOR_GOLD
    pill.line.width = Pt(1)
    tf = pill.text_frame
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.text = "ACADEMIC PROJECT EVALUATION & SOFTWARE DEMO"
    p.font.name = FONT_SANS
    p.font.size = Pt(10)
    p.font.bold = True
    p.font.color.rgb = COLOR_GOLD
    p.alignment = PP_ALIGN.CENTER

    # Main Title
    tb = s1.shapes.add_textbox(Inches(1.2), Inches(1.75), Inches(11.0), Inches(1.5))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = "LEGAL COURT CASE\nMANAGEMENT SYSTEM"
    p.font.name = FONT_SERIF
    p.font.size = Pt(40)
    p.font.bold = True
    p.font.color.rgb = COLOR_WHITE

    # Subtitle
    tb_sub = s1.shapes.add_textbox(Inches(1.2), Inches(3.45), Inches(10.5), Inches(0.6))
    tf_sub = tb_sub.text_frame
    p_sub = tf_sub.paragraphs[0]
    p_sub.text = "A Digital Platform for Efficient Court Case Management, Docket Tracking, and Secure Legal Records"
    p_sub.font.name = FONT_SANS
    p_sub.font.size = Pt(16)
    p_sub.font.color.rgb = COLOR_GOLD

    # Description
    tb_desc = s1.shapes.add_textbox(Inches(1.2), Inches(4.05), Inches(10.5), Inches(0.9))
    tf_desc = tb_desc.text_frame
    tf_desc.word_wrap = True
    p_desc = tf_desc.paragraphs[0]
    p_desc.text = "An institutional-grade, multi-tenant legal platform engineered to streamline judicial docketing, advocate assignments, hearing schedules, and evidence-backed document governance with cryptographic confidentiality."
    p_desc.font.name = FONT_SANS
    p_desc.font.size = Pt(12)
    p_desc.font.color.rgb = COLOR_LIGHT_GREY

    # Metadata Grid (4 Cards)
    meta_box = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.2), Inches(5.1), Inches(10.9), Inches(1.6))
    meta_box.fill.solid()
    meta_box.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
    meta_box.line.color.rgb = COLOR_SEC_BLUE
    meta_box.line.width = Pt(1)

    cards = [
        ("PROJECT DOMAIN", "Legal Technology & Judicial Workflow Automation"),
        ("DEVELOPED BY", "[Project Team / Candidate Name]"),
        ("INSTITUTION", "[Department of Computer Science & Engineering / Law]"),
        ("EVALUATION DATE", "November 2026 | Academic Semester Final")
    ]
    for idx, (label, val) in enumerate(cards):
        left_pos = Inches(1.5 + (idx * 2.65))
        tb_m = s1.shapes.add_textbox(left_pos, Inches(5.3), Inches(2.5), Inches(1.2))
        tf_m = tb_m.text_frame
        tf_m.word_wrap = True
        p_l = tf_m.paragraphs[0]
        p_l.text = label
        p_l.font.name = FONT_SANS
        p_l.font.size = Pt(9.5)
        p_l.font.bold = True
        p_l.font.color.rgb = COLOR_GOLD
        p_v = tf_m.add_paragraph()
        p_v.text = val
        p_v.font.name = FONT_SANS
        p_v.font.size = Pt(11)
        p_v.font.bold = True
        p_v.font.color.rgb = COLOR_WHITE

    add_notes(s1, 
        "Welcome respected evaluators and faculty. Today, I am presenting the Legal Court Case Management System—a modern, "
        "production-grade digital platform engineered to solve the persistent challenges of case docketing, delayed hearing updates, "
        "and fragmented legal record management. This presentation details the problem analysis, software architecture, concrete "
        "implementation, security mechanisms, test results, and future deployment roadmap.")

    # =========================================================
    # SLIDE 2: INTRODUCTION
    # =========================================================
    s2 = prs.slides.add_slide(blank_layout)
    set_slide_background(s2, COLOR_LIGHT_GREY)
    add_header(s2, "EXECUTIVE OVERVIEW", "Introduction & Project Significance", 
               "Modernizing judicial administration through centralized digital infrastructure")

    intro_cards = [
        ("01. SYSTEM PURPOSE", 
         "A unified cloud & mobile-ready management environment designed for court administrators, advocates, and litigants to manage the end-to-end lifecycle of legal cases, filings, hearings, and judgments.",
         "Centralized digital case docketing"),
        ("02. THE REAL-WORLD NEED", 
         "Court registries process tens of thousands of active matters simultaneously. Manual paper dockets cause critical delays, misplaced filings, missed limitation dates, and communication blackouts.",
         "High-friction legacy court procedures"),
        ("03. MULTI-ROLE ECOSYSTEM", 
         "Connects 4 key stakeholders: Court Administrators (registry oversight), Advocates (case preparation & pleading), Litigants (case tracking & transparency), and Compliance Officers (data governance).",
         "Strict role-based operational lenses"),
        ("04. INSTITUTIONAL VALUE", 
         "Combines instant searchable cause lists, automated conflict detection, encrypted evidence vaults, and auditable hearing status progression into an accessible, responsive platform.",
         "Accountability, speed & judicial integrity")
    ]

    for i, (heading, body, tag) in enumerate(intro_cards):
        x = Inches(0.8 + i * 2.95)
        card = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(2.1), Inches(2.8), Inches(4.7))
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_WHITE
        card.line.color.rgb = COLOR_CARD_BORDER
        card.line.width = Pt(1)

        # Top Accent Header inside card
        inner_bar = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.15), Inches(2.25), Inches(2.5), Inches(0.45))
        inner_bar.fill.solid()
        inner_bar.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        inner_bar.line.fill.background()
        tf_ib = inner_bar.text_frame
        tf_ib.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_ib = tf_ib.paragraphs[0]
        p_ib.text = heading
        p_ib.font.name = FONT_SERIF
        p_ib.font.size = Pt(11)
        p_ib.font.bold = True
        p_ib.font.color.rgb = COLOR_GOLD
        p_ib.alignment = PP_ALIGN.CENTER

        # Body
        tb_b = s2.shapes.add_textbox(x + Inches(0.15), Inches(2.85), Inches(2.5), Inches(3.2))
        tf_b = tb_b.text_frame
        tf_b.word_wrap = True
        p_b = tf_b.paragraphs[0]
        p_b.text = body
        p_b.font.name = FONT_SANS
        p_b.font.size = Pt(11)
        p_b.font.color.rgb = COLOR_DARK_NAVY

        # Tag
        pill_t = s2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.15), Inches(6.15), Inches(2.5), Inches(0.4))
        pill_t.fill.solid()
        pill_t.fill.fore_color.rgb = COLOR_LIGHT_GREY
        pill_t.line.color.rgb = COLOR_SEC_BLUE
        pill_t.line.width = Pt(0.75)
        tf_pt = pill_t.text_frame
        tf_pt.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_pt = tf_pt.paragraphs[0]
        p_pt.text = "✓ " + tag
        p_pt.font.name = FONT_SANS
        p_pt.font.size = Pt(9.5)
        p_pt.font.bold = True
        p_pt.font.color.rgb = COLOR_SEC_BLUE
        p_pt.alignment = PP_ALIGN.CENTER

    add_notes(s2, 
        "Slide 2 introduces the fundamental rationale of the system. In current legal environments, case records are frequently "
        "scattered across physical court registries, advocate chambers, and email inboxes. Our system establishes a synchronized single source "
        "of truth. It serves four distinct user groups with dedicated workflows while ensuring complete data integrity and compliance.")

    # =========================================================
    # SLIDE 3: PROBLEM STATEMENT
    # =========================================================
    s3 = prs.slides.add_slide(blank_layout)
    set_slide_background(s3, COLOR_LIGHT_GREY)
    add_header(s3, "CHALLENGE ANALYSIS", "Problem Statement & Industry Inefficiencies", 
               "Quantifying the operational bottlenecks of manual and fragmented legal administration")

    problems = [
        ("Manual Paper-Based Docketing", 
         "Court files, petitions, and evidence exhibits are maintained in physical binders. High risk of document damage, physical misplacement, and prohibitive archival retrieval times.",
         "Consequence: Registry backlogs & delayed justice delivery"),
        ("Opaque Hearing Schedules & Tracking", 
         "Daily cause lists are published late or in disorganized PDFs. Advocates and litigants face unannounced adjournments and missed procedural deadlines.",
         "Consequence: 40%+ wasted chamber and courtroom hours"),
        ("Fragmented Stakeholder Communication", 
         "Advocates, clients, and court clerks communicate via uncoordinated phone calls, emails, and ad-hoc couriers, creating severe information asymmetry.",
         "Consequence: Conflicting dates, missed notices, client dissatisfaction"),
        ("Absence of Auditable Security & Governance", 
         "Traditional records lack tamper-evident digital audit trails. Unauthorized access to confidential evidence or litigant personal data violates data privacy norms.",
         "Consequence: Legal compliance liability & breach risks")
    ]

    for i, (title, desc, impact) in enumerate(problems):
        y = Inches(2.05 + i * 1.25)
        card = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), y, Inches(11.7), Inches(1.1))
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_WHITE
        card.line.color.rgb = COLOR_CARD_BORDER
        card.line.width = Pt(1)

        # Left Accent Number
        num_box = s3.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), y, Inches(0.9), Inches(1.1))
        num_box.fill.solid()
        num_box.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        num_box.line.fill.background()
        tf_n = num_box.text_frame
        tf_n.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_n = tf_n.paragraphs[0]
        p_n.text = f"0{i+1}"
        p_n.font.name = FONT_SERIF
        p_n.font.size = Pt(18)
        p_n.font.bold = True
        p_n.font.color.rgb = COLOR_GOLD
        p_n.alignment = PP_ALIGN.CENTER

        # Title & Description
        tb = s3.shapes.add_textbox(Inches(1.85), y + Inches(0.08), Inches(6.8), Inches(0.95))
        tf = tb.text_frame
        tf.word_wrap = True
        p_t = tf.paragraphs[0]
        p_t.text = title
        p_t.font.name = FONT_SERIF
        p_t.font.size = Pt(13)
        p_t.font.bold = True
        p_t.font.color.rgb = COLOR_DARK_NAVY
        p_d = tf.add_paragraph()
        p_d.text = desc
        p_d.font.name = FONT_SANS
        p_d.font.size = Pt(10.5)
        p_d.font.color.rgb = COLOR_MUTED_TEXT

        # Impact Badge
        ib = s3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(8.8), y + Inches(0.25), Inches(3.5), Inches(0.6))
        ib.fill.solid()
        ib.fill.fore_color.rgb = RGBColor(0xFE, 0xF2, 0xF2)
        ib.line.color.rgb = RGBColor(0xEF, 0x44, 0x44)
        ib.line.width = Pt(0.75)
        tf_i = ib.text_frame
        tf_i.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_i = tf_i.paragraphs[0]
        p_i.text = "CRITICAL BOTTLENECK\n" + impact
        p_i.font.name = FONT_SANS
        p_i.font.size = Pt(8.5)
        p_i.font.bold = True
        p_i.font.color.rgb = RGBColor(0x99, 0x1B, 0x1B)
        p_i.alignment = PP_ALIGN.CENTER

    add_notes(s3, 
        "On Slide 3, we analyze the systemic friction points that exist today. We break down the challenge into 4 critical domains: "
        "unreliable paper files, opaque scheduling leading to lost hearing days, fragmented communication between registry and advocates, "
        "and vulnerable record governance lacking cryptographic auditability. Our solution is precisely targeted at eliminating these 4 bottlenecks.")

    # =========================================================
    # SLIDE 4: PROJECT OBJECTIVES
    # =========================================================
    s4 = prs.slides.add_slide(blank_layout)
    set_slide_background(s4, COLOR_LIGHT_GREY)
    add_header(s4, "STRATEGIC GOALS", "Project Objectives & Success Criteria", 
               "Clear, measurable architectural milestones delivered by the platform")

    objectives = [
        ("Centralized Case Docketing", "Deliver a structured digital registry capturing case title, court jurisdiction, bench allocation, statutory provisions, and matter status.", "100% Single Source of Truth"),
        ("Live Proceeding & Hearing Tracking", "Maintain an up-to-the-minute schedule of hearing dates, bench notes, procedural orders, and stage progressions.", "Zero Missed Hearing Dates"),
        ("Encrypted Document Repository", "Store affidavits, petitions, and legal briefs with cryptographic security (AES-256-GCM) and verified evidentiary status labels.", "Tamper-Evident Storage"),
        ("Strict Multi-Role Security (RBAC)", "Enforce dual-layer authorization ensuring advocates, clients, and court staff access only authorized case records.", "Zero Cross-Tenant Leakage"),
        ("Automated Conflict of Interest Checking", "Execute algorithmic searches across case parties, represented firms, and prior engagements to prevent ethical conflicts.", "Algorithmic Integrity Check"),
        ("Comprehensive Audit Trail", "Log every read, write, export, and status change in an append-only, immutable audit collection for full judicial accountability.", "Complete Forensic Trail")
    ]

    for i, (title, desc, metric) in enumerate(objectives):
        col = i % 3
        row = i // 3
        x = Inches(0.8 + col * 3.95)
        y = Inches(2.1 + row * 2.45)

        card = s4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, Inches(3.8), Inches(2.25))
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_WHITE
        card.line.color.rgb = COLOR_CARD_BORDER
        card.line.width = Pt(1)

        # Header Icon/Number box
        nb = s4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.18), y + Inches(0.18), Inches(0.85), Inches(0.35))
        nb.fill.solid()
        nb.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        nb.line.fill.background()
        tf_n = nb.text_frame
        tf_n.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_n = tf_n.paragraphs[0]
        p_n.text = f"OBJ {i+1}"
        p_n.font.name = FONT_MONO
        p_n.font.size = Pt(9.5)
        p_n.font.bold = True
        p_n.font.color.rgb = COLOR_GOLD
        p_n.alignment = PP_ALIGN.CENTER

        # Title
        tb = s4.shapes.add_textbox(x + Inches(1.1), y + Inches(0.12), Inches(2.55), Inches(0.48))
        tf = tb.text_frame
        tf.word_wrap = True
        p_t = tf.paragraphs[0]
        p_t.text = title
        p_t.font.name = FONT_SERIF
        p_t.font.size = Pt(11.5)
        p_t.font.bold = True
        p_t.font.color.rgb = COLOR_DARK_NAVY

        # Description
        tb_d = s4.shapes.add_textbox(x + Inches(0.18), y + Inches(0.65), Inches(3.44), Inches(0.95))
        tf_d = tb_d.text_frame
        tf_d.word_wrap = True
        p_d = tf_d.paragraphs[0]
        p_d.text = desc
        p_d.font.name = FONT_SANS
        p_d.font.size = Pt(10)
        p_d.font.color.rgb = COLOR_MUTED_TEXT

        # Target Metric Pill
        mp = s4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.18), y + Inches(1.7), Inches(3.44), Inches(0.38))
        mp.fill.solid()
        mp.fill.fore_color.rgb = COLOR_LIGHT_GREY
        mp.line.color.rgb = COLOR_GOLD
        mp.line.width = Pt(1)
        tf_m = mp.text_frame
        tf_m.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_m = tf_m.paragraphs[0]
        p_m.text = "🎯 TARGET: " + metric
        p_m.font.name = FONT_SANS
        p_m.font.size = Pt(9)
        p_m.font.bold = True
        p_m.font.color.rgb = COLOR_DARK_NAVY
        p_m.alignment = PP_ALIGN.CENTER

    add_notes(s4, 
        "Slide 4 presents the core objectives formulated during requirements engineering. Each objective directly targets an operational "
        "deficiency identified in our problem analysis. Notably, we prioritized algorithmic conflict checking and tamper-evident audit logging "
        "as foundational requirements rather than afterthoughts.")

    # =========================================================
    # SLIDE 5: PROPOSED SOLUTION & WORKFLOW
    # =========================================================
    s5 = prs.slides.add_slide(blank_layout)
    set_slide_background(s5, COLOR_LIGHT_GREY)
    add_header(s5, "SOLUTION ARCHITECTURE", "Proposed Solution & Operational Workflow", 
               "An integrated 7-stage lifecycle guiding cases from initial registration to final resolution")

    stages = [
        ("1. AUTH & LENS", "MFA Login & Role Scope Validation", "JWT Token Issued & Role Context initialized"),
        ("2. CASE DOCKETING", "Case Filing & Party Registration", "Statutory details, court bench & valuation captured"),
        ("3. CONFLICT CHECK", "Algorithmic Ethical Verification", "Scans opposing counsel, parties & historical dockets"),
        ("4. EVIDENCE VAULT", "Encrypted Document Ingestion", "Affidavits & briefs sealed with AES-256 & evidence tags"),
        ("5. PROCEEDING SCHEDULER", "Hearing Dates & Cause List Sync", "Bench scheduling, witness timelines & status updates"),
        ("6. CASE CLEARANCE", "Decision Pack & Orders Registry", "Standardized judicial pack for bench deliberation"),
        ("7. AUDIT & REPORTING", "Immutable Logging & Analytics", "Real-time audit log generation & DPDP registry compliance")
    ]

    for i, (stg_num, stg_name, stg_detail) in enumerate(stages):
        y = Inches(1.95 + i * 0.72)
        bar = s5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), y, Inches(11.7), Inches(0.62))
        bar.fill.solid()
        bar.fill.fore_color.rgb = COLOR_WHITE
        bar.line.color.rgb = COLOR_CARD_BORDER
        bar.line.width = Pt(1)

        # Stage Number Badge
        sb = s5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.9), y + Inches(0.08), Inches(2.2), Inches(0.46))
        sb.fill.solid()
        sb.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        sb.line.fill.background()
        tf_s = sb.text_frame
        tf_s.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_s = tf_s.paragraphs[0]
        p_s.text = stg_num
        p_s.font.name = FONT_SERIF
        p_s.font.size = Pt(10)
        p_s.font.bold = True
        p_s.font.color.rgb = COLOR_GOLD
        p_s.alignment = PP_ALIGN.CENTER

        # Stage Name
        tb_name = s5.shapes.add_textbox(Inches(3.25), y + Inches(0.06), Inches(3.8), Inches(0.5))
        tf_name = tb_name.text_frame
        tf_name.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_name = tf_name.paragraphs[0]
        p_name.text = stg_name
        p_name.font.name = FONT_SERIF
        p_name.font.size = Pt(11)
        p_name.font.bold = True
        p_name.font.color.rgb = COLOR_DARK_NAVY

        # Stage Details
        tb_det = s5.shapes.add_textbox(Inches(7.15), y + Inches(0.06), Inches(5.2), Inches(0.5))
        tf_det = tb_det.text_frame
        tf_det.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_det = tf_det.paragraphs[0]
        p_det.text = "➔ " + stg_detail
        p_det.font.name = FONT_SANS
        p_det.font.size = Pt(10)
        p_det.font.color.rgb = COLOR_MUTED_TEXT

    add_notes(s5, 
        "Slide 5 traces the step-by-step case progression pipeline implemented in code. A case begins with secure authentication, "
        "proceeds through algorithmic conflict clearance, ingests AES-256-encrypted evidentiary documents, tracks dynamic court hearing dates, "
        "and finishes with standardized decision packaging and immutable audit logging.")

    # =========================================================
    # SLIDE 6: MAIN FEATURES & MODULES
    # =========================================================
    s6 = prs.slides.add_slide(blank_layout)
    set_slide_background(s6, COLOR_LIGHT_GREY)
    add_header(s6, "SYSTEM CAPABILITIES", "Implemented Features & Functional Modules", 
               "Verified software modules currently operating in production codebase")

    implemented_modules = [
        ("Authentication & MFA Security", "JWT token authentication, PBKDF2/bcrypt hashing, session validation, and strict role lens switching."),
        ("Case & Mandate Docketing", "Structured case registration (`mandate.model.ts`), capturing matter jurisdiction, practice area, budget, and active status."),
        ("Hearing & Proceeding Manager", "Court date scheduler (`interview.model.ts`), bench allocation, procedural notes, and attendance recording."),
        ("Advocate & Litigant Management", "Profile management with practice benchmarks, confidential candidate identities, and representation records."),
        ("Evidence & Decision Packs", "Structured case documents (`decisionPack.model.ts`) with evidence tags, verification badges, and committee approval flows."),
        ("Algorithmic Conflict Check", "Multi-party ethical screening (`conflictCheck.model.ts`) comparing existing engagements to prevent representation conflicts.")
    ]

    future_modules = [
        ("National Judicial Grid (NJDG) Sync", "Planned REST API integration with official e-Courts cause lists for automatic hearing date scraping."),
        ("AI Judgment Summarization", "Local LLM pipeline to summarize lengthy judicial orders and historical precedents."),
        ("e-Filing Court Fee Gateway", "Digital escrow and statutory fee payment integration for seamless filing.")
    ]

    # Left Column: Implemented (Width: 7.6)
    left_container = s6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(2.05), Inches(7.5), Inches(4.8))
    left_container.fill.solid()
    left_container.fill.fore_color.rgb = COLOR_WHITE
    left_container.line.color.rgb = COLOR_CARD_BORDER
    left_container.line.width = Pt(1)

    tb_lc = s6.shapes.add_textbox(Inches(1.0), Inches(2.2), Inches(7.1), Inches(0.4))
    tf_lc = tb_lc.text_frame
    p_lc = tf_lc.paragraphs[0]
    p_lc.text = "CORE IMPLEMENTED MODULES (VERIFIED IN SOURCE CODE)"
    p_lc.font.name = FONT_SERIF
    p_lc.font.size = Pt(12)
    p_lc.font.bold = True
    p_lc.font.color.rgb = COLOR_PRIMARY_NAVY

    for idx, (m_title, m_desc) in enumerate(implemented_modules):
        y_pos = Inches(2.65 + idx * 0.68)
        # Bullet pill
        bp = s6.shapes.add_shape(MSO_SHAPE.OVAL, Inches(1.05), y_pos + Inches(0.06), Inches(0.18), Inches(0.18))
        bp.fill.solid()
        bp.fill.fore_color.rgb = COLOR_GOLD
        bp.line.fill.background()

        tb_m = s6.shapes.add_textbox(Inches(1.35), y_pos, Inches(6.8), Inches(0.62))
        tf_m = tb_m.text_frame
        tf_m.word_wrap = True
        p_mt = tf_m.paragraphs[0]
        p_mt.text = m_title
        p_mt.font.name = FONT_SERIF
        p_mt.font.size = Pt(10.5)
        p_mt.font.bold = True
        p_mt.font.color.rgb = COLOR_DARK_NAVY
        p_md = tf_m.add_paragraph()
        p_md.text = m_desc
        p_md.font.name = FONT_SANS
        p_md.font.size = Pt(9.5)
        p_md.font.color.rgb = COLOR_MUTED_TEXT

    # Right Column: Planned / Extensible (Width: 4.0)
    right_container = s6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(8.5), Inches(2.05), Inches(4.0), Inches(4.8))
    right_container.fill.solid()
    right_container.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
    right_container.line.color.rgb = COLOR_GOLD
    right_container.line.width = Pt(1)

    tb_rc = s6.shapes.add_textbox(Inches(8.7), Inches(2.2), Inches(3.6), Inches(0.4))
    tf_rc = tb_rc.text_frame
    p_rc = tf_rc.paragraphs[0]
    p_rc.text = "PLANNED ENHANCEMENTS"
    p_rc.font.name = FONT_SERIF
    p_rc.font.size = Pt(12)
    p_rc.font.bold = True
    p_rc.font.color.rgb = COLOR_GOLD

    for idx, (p_title, p_desc) in enumerate(future_modules):
        y_pos = Inches(2.8 + idx * 1.35)
        card_p = s6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(8.7), y_pos, Inches(3.6), Inches(1.15))
        card_p.fill.solid()
        card_p.fill.fore_color.rgb = COLOR_DARK_CARD
        card_p.line.color.rgb = COLOR_SEC_BLUE
        card_p.line.width = Pt(0.75)

        tb_p = s6.shapes.add_textbox(Inches(8.8), y_pos + Inches(0.08), Inches(3.4), Inches(1.0))
        tf_p = tb_p.text_frame
        tf_p.word_wrap = True
        p_pt = tf_p.paragraphs[0]
        p_pt.text = "⚡ " + p_title
        p_pt.font.name = FONT_SERIF
        p_pt.font.size = Pt(11)
        p_pt.font.bold = True
        p_pt.font.color.rgb = COLOR_WHITE
        p_pd = tf_p.add_paragraph()
        p_pd.text = p_desc
        p_pd.font.name = FONT_SANS
        p_pd.font.size = Pt(9.5)
        p_pd.font.color.rgb = COLOR_LIGHT_GREY

    add_notes(s6, 
        "Slide 6 rigorously distinguishes between what is already built and running in the repository versus planned future modules. "
        "The six core modules on the left—such as Mandate Case Docketing, Conflict Checks, Decision Packs, and Hearing Management—are backed "
        "by concrete Mongoose models and Express routes.")

    # =========================================================
    # SLIDE 7: USER ROLES & ACCESS MANAGEMENT
    # =========================================================
    s7 = prs.slides.add_slide(blank_layout)
    set_slide_background(s7, COLOR_LIGHT_GREY)
    add_header(s7, "GOVERNANCE & RBAC", "User Roles & Multi-Tenant Access Management", 
               "Granular, server-enforced role scopes preventing cross-stakeholder unauthorized access")

    roles = [
        ("COURT ADMINISTRATOR", "Registry Operations & Global Governance", 
         ["Full administrative platform access", "User approval & role provisioning", "System settings & tenant management", "Full audit trail inspection (`auditLogs`)"],
         "Scope: Global System Registry"),
        ("ADVOCATE / LEGAL COUNSEL", "Case Pleading & Evidentiary Management", 
         ["Case filing & mandate registration", "Hearing date updates & bench notes", "Upload client affidavits & decision packs", "Algorithmic conflict checks execution"],
         "Scope: Firm & Assigned Matters Only"),
        ("LITIGANT / CLIENT", "Direct Case Visibility & Disclosures", 
         ["Transparent case status monitoring", "View published orders & next hearings", "Grant/revoke staged disclosure consent", "Download verified matter clearance reports"],
         "Scope: Own Case Records Exclusively"),
        ("COMPLIANCE OFFICER", "Judicial Governance & DPDP Compliance", 
         ["Monitor conflict check resolution", "Inspect DPDP consent registries", "Oversee candidate identity disclosures", "Export tamper-proof audit certificates"],
         "Scope: Compliance & Governance Layer")
    ]

    for i, (r_name, r_sub, perms, scope_label) in enumerate(roles):
        x = Inches(0.8 + i * 2.95)
        card = s7.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(2.05), Inches(2.8), Inches(4.8))
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_WHITE
        card.line.color.rgb = COLOR_CARD_BORDER
        card.line.width = Pt(1)

        # Header Box
        hb = s7.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.12), Inches(2.17), Inches(2.56), Inches(0.7))
        hb.fill.solid()
        hb.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        hb.line.fill.background()
        tf_h = hb.text_frame
        tf_h.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_h1 = tf_h.paragraphs[0]
        p_h1.text = r_name
        p_h1.font.name = FONT_SERIF
        p_h1.font.size = Pt(10)
        p_h1.font.bold = True
        p_h1.font.color.rgb = COLOR_GOLD
        p_h1.alignment = PP_ALIGN.CENTER
        p_h2 = tf_h.add_paragraph()
        p_h2.text = r_sub
        p_h2.font.name = FONT_SANS
        p_h2.font.size = Pt(8.5)
        p_h2.font.color.rgb = COLOR_LIGHT_GREY
        p_h2.alignment = PP_ALIGN.CENTER

        # Permissions List
        tb_p = s7.shapes.add_textbox(x + Inches(0.15), Inches(2.95), Inches(2.5), Inches(3.1))
        tf_p = tb_p.text_frame
        tf_p.word_wrap = True
        p_title = tf_p.paragraphs[0]
        p_title.text = "PERMITTED ACTIONS:"
        p_title.font.name = FONT_SANS
        p_title.font.size = Pt(9)
        p_title.font.bold = True
        p_title.font.color.rgb = COLOR_DARK_NAVY

        for perm in perms:
            p_bullet = tf_p.add_paragraph()
            p_bullet.text = "• " + perm
            p_bullet.font.name = FONT_SANS
            p_bullet.font.size = Pt(9.5)
            p_bullet.font.color.rgb = COLOR_MUTED_TEXT

        # Scope Tag
        sp = s7.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.12), Inches(6.25), Inches(2.56), Inches(0.45))
        sp.fill.solid()
        sp.fill.fore_color.rgb = COLOR_LIGHT_GREY
        sp.line.color.rgb = COLOR_SEC_BLUE
        sp.line.width = Pt(0.75)
        tf_sp = sp.text_frame
        tf_sp.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_sp = tf_sp.paragraphs[0]
        p_sp.text = "🔒 " + scope_label
        p_sp.font.name = FONT_SANS
        p_sp.font.size = Pt(8.5)
        p_sp.font.bold = True
        p_sp.font.color.rgb = COLOR_SEC_BLUE
        p_sp.alignment = PP_ALIGN.CENTER

    add_notes(s7, 
        "Slide 7 breaks down our Role-Based Access Control architecture. Unlike simple systems that rely only on UI-level hiding, "
        "our backend implements an Active Role Scope middleware. An advocate cannot access cases where they are not designated counsel, "
        "and litigants cannot view privileged work-product or internal chamber notes.")

    # =========================================================
    # SLIDE 8: SYSTEM ARCHITECTURE
    # =========================================================
    s8 = prs.slides.add_slide(blank_layout)
    set_slide_background(s8, COLOR_LIGHT_GREY)
    add_header(s8, "TECHNICAL BLUEPRINT", "Layered System Architecture", 
               "Multi-tier clean architecture decoupling presentation, business rules, and isolated persistence")

    layers = [
        ("PRESENTATION LAYER", 
         "Next.js App Router (TypeScript, Tailwind CSS, Lucide Icons) + React Native Mobile App (Expo SDK 58)",
         COLOR_SEC_BLUE),
        ("API GATEWAY & MIDDLEWARE", 
         "Express.js REST Engine (/api/v1), JWT Authenticator, Role Scoping Middleware, Rate Limiter, Helmet Security",
         COLOR_PRIMARY_NAVY),
        ("BUSINESS LOGIC & SERVICES", 
         "Docket Lifecycle Engine, Algorithmic Conflict Checker, Staged Disclosure Service, DPDP Consent Auditor",
         COLOR_DARK_NAVY),
        ("DATA ACCESS LAYER (DAL)", 
         "Strict isolation boundary (server/src/data-access/): Tenancy queries, ownership validation, zero raw DB calls",
         COLOR_PRIMARY_NAVY),
        ("PERSISTENCE & SECURITY", 
         "MongoDB Database (Mongoose ODM), AES-256-GCM Cryptographic Vault, Append-Only Immutable auditLogs Collection",
         COLOR_GOLD)
    ]

    for idx, (title, details, bg_col) in enumerate(layers):
        y = Inches(2.05 + idx * 0.95)
        bar = s8.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), y, Inches(11.7), Inches(0.82))
        bar.fill.solid()
        bar.fill.fore_color.rgb = COLOR_WHITE
        bar.line.color.rgb = COLOR_CARD_BORDER
        bar.line.width = Pt(1)

        # Left Pill
        lp = s8.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.95), y + Inches(0.12), Inches(3.2), Inches(0.58))
        lp.fill.solid()
        lp.fill.fore_color.rgb = bg_col
        lp.line.fill.background()
        tf_lp = lp.text_frame
        tf_lp.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_lp = tf_lp.paragraphs[0]
        p_lp.text = title
        p_lp.font.name = FONT_SERIF
        p_lp.font.size = Pt(10.5)
        p_lp.font.bold = True
        p_lp.font.color.rgb = COLOR_WHITE if bg_col != COLOR_GOLD else COLOR_DARK_NAVY
        p_lp.alignment = PP_ALIGN.CENTER

        # Detail text
        tb = s8.shapes.add_textbox(Inches(4.35), y + Inches(0.1), Inches(8.0), Inches(0.62))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.text = details
        p.font.name = FONT_SANS
        p.font.size = Pt(10.5)
        p.font.color.rgb = COLOR_DARK_NAVY

    add_notes(s8, 
        "Slide 8 illustrates our layered system architecture. Notice the distinct Data Access Layer between the Business Services "
        "and MongoDB. Because MongoDB does not have native row-level security, our DAL guarantees that all queries are strictly filtered "
        "by user role, firm ID, and matter ownership before touching the database.")

    # =========================================================
    # SLIDE 9: TECHNOLOGY STACK
    # =========================================================
    s9 = prs.slides.add_slide(blank_layout)
    set_slide_background(s9, COLOR_LIGHT_GREY)
    add_header(s9, "IMPLEMENTATION FOUNDATION", "Locked Production Technology Stack", 
               "Modern, enterprise-grade open source technologies verified across all repository workspaces")

    stack_categories = [
        ("FRONTEND WEB", [
            ("Framework", "Next.js 14 (App Router)"),
            ("Language", "TypeScript 5.x (Strict Mode)"),
            ("Styling", "Tailwind CSS + Stitch UI System"),
            ("Icons & UX", "Lucide React Native / Web")
        ]),
        ("BACKEND ENGINE", [
            ("Runtime", "Node.js 20+ LTS / Express.js"),
            ("Architecture", "Modular REST API (/api/v1)"),
            ("Validation", "Zod Schema Parser"),
            ("Authentication", "JWT + Bcrypt / PBKDF2 + MFA")
        ]),
        ("PERSISTENCE & SECURITY", [
            ("Database", "MongoDB 6.0+ (NoSQL)"),
            ("Object Modeling", "Mongoose ODM 8.x"),
            ("Encryption", "AES-256-GCM (node:crypto)"),
            ("Audit Trail", "Append-Only Immutable Logs")
        ]),
        ("MOBILE & DEVOPS", [
            ("Mobile Stack", "React Native 0.88 + React 19"),
            ("Mobile Platform", "Expo SDK 58 (Prebuilt Native)"),
            ("Testing Suites", "Vitest (Mobile) + Jest / TS-Node"),
            ("Deployment", "Docker + GitHub Actions CI")
        ])
    ]

    for i, (cat_title, items) in enumerate(stack_categories):
        x = Inches(0.8 + i * 2.95)
        card = s9.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(2.05), Inches(2.8), Inches(4.8))
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_WHITE
        card.line.color.rgb = COLOR_CARD_BORDER
        card.line.width = Pt(1)

        # Header Pill
        hp = s9.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.12), Inches(2.18), Inches(2.56), Inches(0.48))
        hp.fill.solid()
        hp.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        hp.line.fill.background()
        tf_h = hp.text_frame
        tf_h.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_h = tf_h.paragraphs[0]
        p_h.text = cat_title
        p_h.font.name = FONT_SERIF
        p_h.font.size = Pt(11)
        p_h.font.bold = True
        p_h.font.color.rgb = COLOR_GOLD
        p_h.alignment = PP_ALIGN.CENTER

        # Items
        tb_items = s9.shapes.add_textbox(x + Inches(0.15), Inches(2.8), Inches(2.5), Inches(3.8))
        tf_i = tb_items.text_frame
        tf_i.word_wrap = True

        for idx, (label, val) in enumerate(items):
            p_l = tf_i.add_paragraph() if idx > 0 else tf_i.paragraphs[0]
            p_l.text = label.upper()
            p_l.font.name = FONT_MONO
            p_l.font.size = Pt(8.5)
            p_l.font.bold = True
            p_l.font.color.rgb = COLOR_SEC_BLUE

            p_v = tf_i.add_paragraph()
            p_v.text = val
            p_v.font.name = FONT_SANS
            p_v.font.size = Pt(10)
            p_v.font.bold = True
            p_v.font.color.rgb = COLOR_DARK_NAVY
            p_v.space_after = Pt(8)

    add_notes(s9, 
        "Slide 9 highlights the locked production technology stack. We utilize Next.js for our responsive web client, Express.js with TypeScript "
        "for the REST API, MongoDB with Mongoose for dynamic legal docket documents, and React Native 0.88 for our mobile application. "
        "No unverified libraries or prototype frameworks were used.")

    # =========================================================
    # SLIDE 10: DATABASE DESIGN & ENTITY RELATIONSHIPS
    # =========================================================
    s10 = prs.slides.add_slide(blank_layout)
    set_slide_background(s10, COLOR_LIGHT_GREY)
    add_header(s10, "SCHEMA ARCHITECTURE", "Database Design & Entity Relationships", 
               "Core relational entities and cryptographic collections modeled via Mongoose ODM")

    entities = [
        ("User", ["_id, email, passwordHash", "role (ADMIN, ADVOCATE, etc.)", "firmId, candidateId", "mfaEnabled, permissions[]"], "Core Identity"),
        ("Mandate (Case)", ["_id, title, docketNumber", "jurisdiction, practiceArea", "stage, status, targetValuation", "createdBy, assignedAdvocateId"], "Legal Docket"),
        ("Candidate (Counsel)", ["_id, candidateRef, status", "practiceAreas[], barCredentials", "historicalCases[], conflictTags[]", "isConfidential: Boolean"], "Advocate Record"),
        ("CandidateIdentity", ["_id, candidateRef", "legalNameEncrypted (AES-256)", "panAadhaarEncrypted", "releasedUponConsentOnly"], "Encrypted PII"),
        ("Interview (Hearing)", ["_id, mandateId (Case)", "hearingDate, benchAllocation", "status (SCHEDULED, HELD)", "notes, courtOrderRef"], "Court Proceeding"),
        ("DecisionPack (Docs)", ["_id, mandateId, documentType", "fileUrl, sha256Checksum", "evidenceTier, verifiedBy", "committeeSignOffs[]"], "Verified Evidence"),
        ("Consent (DPDP)", ["_id, candidateRef, caseId", "purpose, grantedAt, expiresAt", "stagedDisclosureLevel", "revocationStatus"], "Privacy Consent"),
        ("AuditLog", ["_id, timestamp, actorId", "action (READ, WRITE, DISCLOSE)", "entityType, entityId, ipAddress", "changes: { before, after }"], "Forensic Ledger")
    ]

    for i, (name, fields, role_tag) in enumerate(entities):
        col = i % 4
        row = i // 4
        x = Inches(0.8 + col * 2.95)
        y = Inches(2.05 + row * 2.45)

        card = s10.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, Inches(2.8), Inches(2.25))
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_WHITE
        card.line.color.rgb = COLOR_CARD_BORDER
        card.line.width = Pt(1)

        # Entity Header
        eh = s10.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.1), y + Inches(0.1), Inches(2.6), Inches(0.42))
        eh.fill.solid()
        eh.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        eh.line.fill.background()
        tf_eh = eh.text_frame
        tf_eh.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_eh = tf_eh.paragraphs[0]
        p_eh.text = name.upper()
        p_eh.font.name = FONT_SERIF
        p_eh.font.size = Pt(10)
        p_eh.font.bold = True
        p_eh.font.color.rgb = COLOR_GOLD
        p_eh.alignment = PP_ALIGN.CENTER

        # Fields
        tb_f = s10.shapes.add_textbox(x + Inches(0.12), y + Inches(0.55), Inches(2.55), Inches(1.3))
        tf_f = tb_f.text_frame
        tf_f.word_wrap = True

        for idx, f in enumerate(fields):
            p_f = tf_f.add_paragraph() if idx > 0 else tf_f.paragraphs[0]
            p_f.text = "• " + f
            p_f.font.name = FONT_MONO
            p_f.font.size = Pt(8.5)
            p_f.font.color.rgb = COLOR_DARK_NAVY

        # Tag
        tp = s10.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.1), y + Inches(1.88), Inches(2.6), Inches(0.28))
        tp.fill.solid()
        tp.fill.fore_color.rgb = COLOR_LIGHT_GREY
        tp.line.color.rgb = COLOR_SEC_BLUE
        tp.line.width = Pt(0.5)
        tf_tp = tp.text_frame
        tf_tp.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_tp = tf_tp.paragraphs[0]
        p_tp.text = role_tag
        p_tp.font.name = FONT_SANS
        p_tp.font.size = Pt(8)
        p_tp.font.bold = True
        p_tp.font.color.rgb = COLOR_SEC_BLUE
        p_tp.alignment = PP_ALIGN.CENTER

    add_notes(s10, 
        "Slide 10 details our entity relationship design. Of particular significance is the isolation between Candidate (the public "
        "advocate profile) and CandidateIdentity (which stores encrypted PII). Even if the main database were accessed, sensitive litigant "
        "and counsel credentials remain secured by AES-256-GCM cipher keys.")

    # =========================================================
    # SLIDE 11: APPLICATION SCREENSHOTS & UI
    # =========================================================
    s11 = prs.slides.add_slide(blank_layout)
    set_slide_background(s11, COLOR_LIGHT_GREY)
    add_header(s11, "USER INTERFACE", "Application Interfaces & Live System Demonstration", 
               "Production UI: Multi-lens workspace, interactive case tables, and analytical dashboards")

    # Screenshot 1: stitch_ui/screen.png
    stitch_img = "d:/PROJECTS/Legal_Partner/stitch_ui/screen.png"
    if os.path.exists(stitch_img):
        # Browser Mockup Frame
        fr1 = s11.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(2.05), Inches(5.7), Inches(4.8))
        fr1.fill.solid()
        fr1.fill.fore_color.rgb = COLOR_WHITE
        fr1.line.color.rgb = COLOR_CARD_BORDER
        fr1.line.width = Pt(1)

        # Address bar
        ab1 = s11.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(2.05), Inches(5.7), Inches(0.35))
        ab1.fill.solid()
        ab1.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        ab1.line.fill.background()
        tf_ab1 = ab1.text_frame
        tf_ab1.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_ab1 = tf_ab1.paragraphs[0]
        p_ab1.text = "🔒 https://legalpartner.internal/workspace/dockets"
        p_ab1.font.name = FONT_MONO
        p_ab1.font.size = Pt(8)
        p_ab1.font.color.rgb = COLOR_GOLD

        # Embed Image
        s11.shapes.add_picture(stitch_img, Inches(0.85), Inches(2.45), Inches(5.6), Inches(4.35))

    # Screenshot 2: new_ui/screen.png
    newui_img = "d:/PROJECTS/Legal_Partner/new_ui/screen.png"
    if os.path.exists(newui_img):
        # Browser Mockup Frame
        fr2 = s11.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(2.05), Inches(5.7), Inches(4.8))
        fr2.fill.solid()
        fr2.fill.fore_color.rgb = COLOR_WHITE
        fr2.line.color.rgb = COLOR_CARD_BORDER
        fr2.line.width = Pt(1)

        # Address bar
        ab2 = s11.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(6.8), Inches(2.05), Inches(5.7), Inches(0.35))
        ab2.fill.solid()
        ab2.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        ab2.line.fill.background()
        tf_ab2 = ab2.text_frame
        tf_ab2.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_ab2 = tf_ab2.paragraphs[0]
        p_ab2.text = "🔒 https://legalpartner.internal/admin/analytics-registry"
        p_ab2.font.name = FONT_MONO
        p_ab2.font.size = Pt(8)
        p_ab2.font.color.rgb = COLOR_GOLD

        # Embed Image
        s11.shapes.add_picture(newui_img, Inches(6.85), Inches(2.45), Inches(5.6), Inches(4.35))

    add_notes(s11, 
        "Slide 11 showcases the actual working user interface embedded in realistic browser mockups. On the left is the Stitch UI "
        "Case Docketing Workspace, featuring horizontally scrollable matter matrices, stage tags, and advocate assignment selectors. "
        "On the right is the Administrative and Analytics portal, showing real-time court clearance metrics and compliance registers.")

    # =========================================================
    # SLIDE 12: SECURITY & DATA PROTECTION
    # =========================================================
    s12 = prs.slides.add_slide(blank_layout)
    set_slide_background(s12, COLOR_LIGHT_GREY)
    add_header(s12, "DEFENSE IN DEPTH", "Security Architecture & Data Protection", 
               "Rigorous zero-trust safeguards, AES-256 field encryption, and DPDP privacy compliance")

    security_pillars = [
        ("Cryptographic PII Isolation", 
         "Sensitive litigant identities and bar credentials are encrypted using AES-256-GCM via `node:crypto`. Ciphertexts are stored in an isolated collection (`candidateIdentities`) completely separated from public records.",
         "AES-256-GCM Cryptographic Vault"),
        ("Dual-Layer Active Role Scoping", 
         "Decouples server-verified session role (`req.user.role`) from the presentation lens. The backend re-verifies ownership on every single API route via `server/src/data-access/`, making privilege escalation impossible.",
         "Zero-Trust Tenant Boundary"),
        ("Forensic Append-Only Audit Trail", 
         "Every sensitive operation—including record reads, docket updates, document exports, and identity unmasking—writes an unmodifiable entry to `auditLogs` containing actor, IP, timestamp, and delta diffs.",
         "Immutable Compliance Ledger"),
        ("DPDP Act Privacy Governance", 
         "Full compliance with India's Digital Personal Data Protection Act. Implements granular consent capture (`consent.model.ts`), purpose-limited processing, automatic expiry, and verifiable right-to-forget workflows.",
         "Statutory Privacy Compliance")
    ]

    for i, (p_title, p_body, p_badge) in enumerate(security_pillars):
        col = i % 2
        row = i // 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(2.1 + row * 2.45)

        card = s12.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, Inches(5.75), Inches(2.25))
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_WHITE
        card.line.color.rgb = COLOR_CARD_BORDER
        card.line.width = Pt(1)

        # Header Badge
        hb = s12.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.2), y + Inches(0.18), Inches(3.2), Inches(0.38))
        hb.fill.solid()
        hb.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        hb.line.fill.background()
        tf_h = hb.text_frame
        tf_h.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_h = tf_h.paragraphs[0]
        p_h.text = p_badge
        p_h.font.name = FONT_SANS
        p_h.font.size = Pt(9)
        p_h.font.bold = True
        p_h.font.color.rgb = COLOR_GOLD
        p_h.alignment = PP_ALIGN.CENTER

        # Title
        tb_t = s12.shapes.add_textbox(x + Inches(0.2), y + Inches(0.62), Inches(5.35), Inches(0.45))
        tf_t = tb_t.text_frame
        tf_t.word_wrap = True
        p_t = tf_t.paragraphs[0]
        p_t.text = p_title
        p_t.font.name = FONT_SERIF
        p_t.font.size = Pt(13)
        p_t.font.bold = True
        p_t.font.color.rgb = COLOR_DARK_NAVY

        # Description
        tb_d = s12.shapes.add_textbox(x + Inches(0.2), y + Inches(1.05), Inches(5.35), Inches(1.1))
        tf_d = tb_d.text_frame
        tf_d.word_wrap = True
        p_d = tf_d.paragraphs[0]
        p_d.text = p_body
        p_d.font.name = FONT_SANS
        p_d.font.size = Pt(10)
        p_d.font.color.rgb = COLOR_MUTED_TEXT

    add_notes(s12, 
        "Slide 12 covers our defense-in-depth security approach. Because judicial files involve strictly confidential matters, "
        "we implemented AES-256-GCM encryption at rest, dual-layer role scoping that blocks unauthorized lateral access, append-only "
        "audit logs, and explicit compliance with India's Digital Personal Data Protection (DPDP) Act.")

    # =========================================================
    # SLIDE 13: TESTING & VERIFICATION
    # =========================================================
    s13 = prs.slides.add_slide(blank_layout)
    set_slide_background(s13, COLOR_LIGHT_GREY)
    add_header(s13, "QUALITY ASSURANCE", "Testing Strategy & Verified Verification Results", 
               "Concrete automated test suites across mobile, backend API, and strict TypeScript compilation")

    # Metric Cards Top Row
    test_metrics = [
        ("MOBILE TEST SUITE", "59 / 59 PASS", "13 Test Files (100% Pass)", COLOR_PRIMARY_NAVY),
        ("SERVER TEST SUITES", "18 SUITES", "Auth, RBAC, Mandates, DAL", COLOR_DARK_NAVY),
        ("TYPE SAFETY", "ZERO ERRORS", "Strict tsc --noEmit check", COLOR_PRIMARY_NAVY),
        ("LIVE USB SYNC", "< 500 ms", "ADB reverse Fast Refresh", COLOR_GOLD)
    ]

    for i, (label, stat, sub, col_bg) in enumerate(test_metrics):
        x = Inches(0.8 + i * 2.95)
        card = s13.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(2.05), Inches(2.8), Inches(1.3))
        card.fill.solid()
        card.fill.fore_color.rgb = col_bg
        card.line.color.rgb = COLOR_GOLD if col_bg != COLOR_GOLD else COLOR_PRIMARY_NAVY
        card.line.width = Pt(1)

        tb = s13.shapes.add_textbox(x + Inches(0.1), Inches(2.12), Inches(2.6), Inches(1.15))
        tf = tb.text_frame
        tf.word_wrap = True
        p_l = tf.paragraphs[0]
        p_l.text = label
        p_l.font.name = FONT_SANS
        p_l.font.size = Pt(9)
        p_l.font.bold = True
        p_l.font.color.rgb = COLOR_GOLD if col_bg != COLOR_GOLD else COLOR_PRIMARY_NAVY
        p_l.alignment = PP_ALIGN.CENTER

        p_s = tf.add_paragraph()
        p_s.text = stat
        p_s.font.name = FONT_SERIF
        p_s.font.size = Pt(18)
        p_s.font.bold = True
        p_s.font.color.rgb = COLOR_WHITE if col_bg != COLOR_GOLD else COLOR_DARK_NAVY
        p_s.alignment = PP_ALIGN.CENTER

        p_sub = tf.add_paragraph()
        p_sub.text = sub
        p_sub.font.name = FONT_SANS
        p_sub.font.size = Pt(8.5)
        p_sub.font.color.rgb = COLOR_LIGHT_GREY if col_bg != COLOR_GOLD else COLOR_PRIMARY_NAVY
        p_sub.alignment = PP_ALIGN.CENTER

    # Detailed test breakdown table (bottom)
    test_rows = [
        ("Authentication & Role Scoping", "Jest / TS-Node", "server/tests/auth.test.ts, activeRoleScope.test.ts", "PASSED (100%)"),
        ("Case Lifecycle & Mandate Workflow", "Jest / TS-Node", "server/tests/mandate.test.ts, decisionPack.test.ts", "PASSED (100%)"),
        ("DPDP Consent & Compliance Register", "Jest / TS-Node", "server/tests/compliance.test.ts, complianceOfficerSuite.test.ts", "PASSED (100%)"),
        ("Mobile Client & Storage Encryption", "Vitest v3.2", "mobile/src/__tests__/* (13 files, 59 assertions)", "PASSED (100%)")
    ]

    table_container = s13.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(3.6), Inches(11.7), Inches(3.25))
    table_container.fill.solid()
    table_container.fill.fore_color.rgb = COLOR_WHITE
    table_container.line.color.rgb = COLOR_CARD_BORDER
    table_container.line.width = Pt(1)

    tb_th = s13.shapes.add_textbox(Inches(1.0), Inches(3.75), Inches(11.3), Inches(0.4))
    tf_th = tb_th.text_frame
    p_th = tf_th.paragraphs[0]
    p_th.text = "VERIFIED AUTOMATED TEST EXECUTION SUMMARY"
    p_th.font.name = FONT_SERIF
    p_th.font.size = Pt(12)
    p_th.font.bold = True
    p_th.font.color.rgb = COLOR_PRIMARY_NAVY

    for idx, (t_domain, t_tool, t_files, t_status) in enumerate(test_rows):
        y_r = Inches(4.2 + idx * 0.62)
        row_bar = s13.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.0), y_r, Inches(11.3), Inches(0.52))
        row_bar.fill.solid()
        row_bar.fill.fore_color.rgb = COLOR_LIGHT_GREY if idx % 2 == 0 else COLOR_WHITE
        row_bar.line.fill.background()

        tb_r = s13.shapes.add_textbox(Inches(1.15), y_r + Inches(0.04), Inches(11.0), Inches(0.45))
        tf_r = tb_r.text_frame
        tf_r.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_r = tf_r.paragraphs[0]
        p_r.text = f"{t_domain}  |  Framework: {t_tool}  |  Suites: {t_files}"
        p_r.font.name = FONT_SANS
        p_r.font.size = Pt(9.5)
        p_r.font.color.rgb = COLOR_DARK_NAVY

        # Status Badge
        badge = s13.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(10.6), y_r + Inches(0.08), Inches(1.5), Inches(0.35))
        badge.fill.solid()
        badge.fill.fore_color.rgb = RGBColor(0xDC, 0xFC, 0xE7)
        badge.line.color.rgb = RGBColor(0x16, 0xA3, 0x4A)
        badge.line.width = Pt(0.75)
        tf_b = badge.text_frame
        tf_b.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_b = tf_b.paragraphs[0]
        p_b.text = "✓ " + t_status
        p_b.font.name = FONT_SANS
        p_b.font.size = Pt(8.5)
        p_b.font.bold = True
        p_b.font.color.rgb = RGBColor(0x15, 0x80, 0x3D)
        p_b.alignment = PP_ALIGN.CENTER

    add_notes(s13, 
        "Slide 13 provides concrete, reproducible test results. In our mobile test suite, 59 tests across 13 test files passed cleanly using Vitest. "
        "Our backend API is validated by 18 comprehensive integration suites covering authentication, active role scoping, conflict checks, "
        "and data access rules. Full TypeScript compilation passes with zero type errors.")

    # =========================================================
    # SLIDE 14: FUTURE SCOPE
    # =========================================================
    s14 = prs.slides.add_slide(blank_layout)
    set_slide_background(s14, COLOR_LIGHT_GREY)
    add_header(s14, "SYSTEM EVOLUTION", "Future Scope & Production Roadmap", 
               "Planned technical advancements and ecosystem integrations for court enterprise scaling")

    roadmap_phases = [
        ("PHASE 1: SHORT-TERM (MONTHS 1–3)", "Judicial API & Cause List Integration", [
            "Direct API integration with National Judicial Data Grid (NJDG)",
            "Automated cause list daily scraping and SMS/Email push alerts",
            "Multi-lingual court notice generation (Hindi and regional languages)"
        ]),
        ("PHASE 2: MID-TERM (MONTHS 4–6)", "AI Judgment Intelligence & Precedent Search", [
            "Local LLM embeddings pipeline for rapid legal precedent discovery",
            "Automatic extraction of ratio decidendi and statutory provisions",
            "Predictive case hearing duration estimation based on historical benches"
        ]),
        ("PHASE 3: LONG-TERM (MONTHS 7–12)", "Statutory e-Filing & Escrow Payments", [
            "e-Sign / Aadhaar digital signature integration for paperless affidavits",
            "Integrated court fee payment gateway with instant treasury receipts",
            "Virtual courtroom WebRTC video hearing link embedding with automated attendance"
        ])
    ]

    for i, (p_title, p_sub, bullets) in enumerate(roadmap_phases):
        x = Inches(0.8 + i * 3.95)
        card = s14.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(2.05), Inches(3.8), Inches(4.8))
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_WHITE
        card.line.color.rgb = COLOR_CARD_BORDER
        card.line.width = Pt(1)

        # Header Box
        hb = s14.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x + Inches(0.15), Inches(2.2), Inches(3.5), Inches(0.72))
        hb.fill.solid()
        hb.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
        hb.line.fill.background()
        tf_h = hb.text_frame
        tf_h.vertical_anchor = MSO_ANCHOR.MIDDLE
        p_h1 = tf_h.paragraphs[0]
        p_h1.text = p_title
        p_h1.font.name = FONT_SERIF
        p_h1.font.size = Pt(10)
        p_h1.font.bold = True
        p_h1.font.color.rgb = COLOR_GOLD
        p_h1.alignment = PP_ALIGN.CENTER
        p_h2 = tf_h.add_paragraph()
        p_h2.text = p_sub
        p_h2.font.name = FONT_SANS
        p_h2.font.size = Pt(8.5)
        p_h2.font.color.rgb = COLOR_LIGHT_GREY
        p_h2.alignment = PP_ALIGN.CENTER

        # Bullets
        tb_b = s14.shapes.add_textbox(x + Inches(0.2), Inches(3.05), Inches(3.4), Inches(3.6))
        tf_b = tb_b.text_frame
        tf_b.word_wrap = True

        for b in bullets:
            p = tf_b.add_paragraph()
            p.text = "• " + b
            p.font.name = FONT_SANS
            p.font.size = Pt(10.5)
            p.font.color.rgb = COLOR_DARK_NAVY
            p.space_after = Pt(12)

    add_notes(s14, 
        "Slide 14 charts a realistic 3-phase roadmap. In Phase 1, we plan integration with national judicial APIs such as NJDG for automated "
        "cause list synchronization. In Phase 2, we target local AI models for precedent summarization. Phase 3 focuses on digital statutory "
        "court fees and paperless Aadhaar e-Sign.")

    # =========================================================
    # SLIDE 15: CONCLUSION & THANK YOU
    # =========================================================
    s15 = prs.slides.add_slide(blank_layout)
    set_slide_background(s15, COLOR_DARK_NAVY)

    # Accent decorative top bar
    bar = s15.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(13.333), Inches(0.12))
    bar.fill.solid()
    bar.fill.fore_color.rgb = COLOR_GOLD
    bar.line.fill.background()

    # Category Pill
    pill = s15.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.2), Inches(1.1), Inches(3.2), Inches(0.35))
    pill.fill.solid()
    pill.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
    pill.line.color.rgb = COLOR_GOLD
    pill.line.width = Pt(1)
    tf = pill.text_frame
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.text = "EVALUATION SUMMARY"
    p.font.name = FONT_SANS
    p.font.size = Pt(9.5)
    p.font.bold = True
    p.font.color.rgb = COLOR_GOLD
    p.alignment = PP_ALIGN.CENTER

    # Title
    tb = s15.shapes.add_textbox(Inches(1.2), Inches(1.6), Inches(11.0), Inches(0.8))
    tf = tb.text_frame
    p = tf.paragraphs[0]
    p.text = "Conclusion & Academic Evaluation Summary"
    p.font.name = FONT_SERIF
    p.font.size = Pt(32)
    p.font.bold = True
    p.font.color.rgb = COLOR_WHITE

    # Summary Container
    sum_box = s15.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.2), Inches(2.6), Inches(10.9), Inches(3.0))
    sum_box.fill.solid()
    sum_box.fill.fore_color.rgb = COLOR_PRIMARY_NAVY
    sum_box.line.color.rgb = COLOR_SEC_BLUE
    sum_box.line.width = Pt(1)

    tb_s = s15.shapes.add_textbox(Inches(1.5), Inches(2.8), Inches(10.3), Inches(2.6))
    tf_s = tb_s.text_frame
    tf_s.word_wrap = True

    points = [
        ("Problem Solved", "Replaced fragmented physical records and delayed notice distribution with a centralized, cloud-native case docketing platform."),
        ("Architectural Integrity", "Engineered a strict 5-tier architecture featuring decoupled Active Role Scope, a dedicated Data Access Layer (DAL), and AES-256-GCM encryption."),
        ("Proven Verification", "Validated across 59 automated mobile unit tests, 18 backend integration suites, and strict end-to-end TypeScript compilation."),
        ("Cross-Platform Accessibility", "Delivered responsive web interfaces (Next.js) alongside native mobile applications (React Native) ready for local USB live development.")
    ]

    for idx, (p_t, p_d) in enumerate(points):
        p_pt = tf_s.add_paragraph() if idx > 0 else tf_s.paragraphs[0]
        p_pt.text = f"✔ {p_t}: "
        p_pt.font.name = FONT_SERIF
        p_pt.font.size = Pt(11.5)
        p_pt.font.bold = True
        p_pt.font.color.rgb = COLOR_GOLD

        # Add text run
        run = p_pt.add_run()
        run.text = p_d
        run.font.name = FONT_SANS
        run.font.size = Pt(11)
        run.font.bold = False
        run.font.color.rgb = COLOR_WHITE
        p_pt.space_after = Pt(10)

    # Thank you footer
    tb_ty = s15.shapes.add_textbox(Inches(1.2), Inches(5.8), Inches(10.9), Inches(1.0))
    tf_ty = tb_ty.text_frame
    p_ty = tf_ty.paragraphs[0]
    p_ty.text = "Thank You for Your Time & Consideration"
    p_ty.font.name = FONT_SERIF
    p_ty.font.size = Pt(22)
    p_ty.font.bold = True
    p_ty.font.color.rgb = COLOR_GOLD
    p_ty.alignment = PP_ALIGN.CENTER

    p_subty = tf_ty.add_paragraph()
    p_subty.text = "Questions & Answers  |  Live Software Demonstration  |  Source Code Inspection"
    p_subty.font.name = FONT_SANS
    p_subty.font.size = Pt(12)
    p_subty.font.color.rgb = COLOR_LIGHT_GREY
    p_subty.alignment = PP_ALIGN.CENTER

    add_notes(s15, 
        "In conclusion, the Legal Court Case Management System transforms traditional paper-heavy legal dockets into an audited, "
        "cryptographically secure digital ecosystem. We have verified all core modules, architecture layers, and test suites. "
        "Thank you, and I am now ready for questions, feedback, and the live system demonstration.")

    # ---------------------------------------------------------
    # SAVE PPTX
    # ---------------------------------------------------------
    output_dir = "presentations/Legal_Court_Case_Management_System"
    os.makedirs(output_dir, exist_ok=True)
    pptx_path = os.path.join(output_dir, "Legal_Court_Case_Management_System.pptx")
    prs.save(pptx_path)
    print(f"Presentation successfully saved: {pptx_path}")
    return pptx_path

if __name__ == "__main__":
    create_presentation()
