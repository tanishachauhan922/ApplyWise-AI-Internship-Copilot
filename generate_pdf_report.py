import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    KeepTogether,
    HRFlowable,
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        if self._pageNumber == 1:
            return  # Skip cover page

        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))

        # Header
        self.drawString(54, 750, "ApplyWise – Full-Stack Architecture, Internal Workflows & Interview Guide")
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.5)
        self.line(54, 744, 558, 744)

        # Footer
        self.line(54, 48, 558, 48)
        self.drawString(54, 36, "Confidential – ApplyWise Technical Architecture Guide")
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(558, 36, page_str)
        self.restoreState()


def build_pdf(filename="ApplyWise_Codebase_Architecture_and_Interview_Guide.pdf"):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54,
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'CoverTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=26,
        leading=32,
        textColor=colors.HexColor('#0f172a'),
        alignment=0,
    )

    subtitle_style = ParagraphStyle(
        'CoverSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=13,
        leading=18,
        textColor=colors.HexColor('#475569'),
    )

    h1_style = ParagraphStyle(
        'SectionH1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=16,
        leading=22,
        textColor=colors.HexColor('#0f172a'),
        spaceBefore=14,
        spaceAfter=6,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        'SectionH2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=17,
        textColor=colors.HexColor('#1e293b'),
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        'BodyDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=14.5,
        textColor=colors.HexColor('#334155'),
        spaceAfter=6,
    )

    bullet_style = ParagraphStyle(
        'BulletText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=14,
        textColor=colors.HexColor('#334155'),
        leftIndent=12,
        spaceAfter=3,
    )

    code_style = ParagraphStyle(
        'CodeSnippet',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=8,
        leading=11.5,
        textColor=colors.HexColor('#0f172a'),
        backColor=colors.HexColor('#f8fafc'),
    )

    callout_style = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13.5,
        textColor=colors.HexColor('#1e3a8a'),
    )

    story = []

    # ================= COVER PAGE =================
    story.append(Spacer(1, 40))
    story.append(Paragraph("APPLYWISE – AI INTERNSHIP COPILOT", ParagraphStyle(
        'SuperTag',
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=12,
        textColor=colors.HexColor('#2563eb'),
        spaceAfter=10
    )))
    story.append(Paragraph("Full-Stack Codebase Architecture, End-to-End Workflow Analysis & Interview Guide", title_style))
    story.append(Spacer(1, 10))
    story.append(Paragraph("A comprehensive, production-grade technical breakdown explaining every file, folder, API, schema, Gemini prompt, and architectural pattern for technical interviews.", subtitle_style))
    story.append(Spacer(1, 20))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#2563eb'), spaceBefore=5, spaceAfter=20))

    meta_table_data = [
        [Paragraph("<b>Target Stack:</b>", body_style), Paragraph("React 18, Tailwind CSS, Node.js, Express, MongoDB (Mongoose), Google Gemini API", body_style)],
        [Paragraph("<b>Author / Role:</b>", body_style), Paragraph("Full-Stack Software Engineering Intern Candidate", body_style)],
        [Paragraph("<b>Documentation Scope:</b>", body_style), Paragraph("Client-Server Architecture, Database Models, REST Endpoints, Prompt Engineering, Data Flows, and Interview Preparation", body_style)],
        [Paragraph("<b>Status:</b>", body_style), Paragraph("Verified Production Build (Vite + Express Unified)", body_style)],
    ]
    t_meta = Table(meta_table_data, colWidths=[130, 374])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#e2e8f0')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_meta)

    story.append(Spacer(1, 30))

    toc_box = [
        [Paragraph("<b>TABLE OF CONTENTS</b>", ParagraphStyle('TOCHead', fontName='Helvetica-Bold', fontSize=10, leading=14, textColor=colors.HexColor('#0f172a')))],
        [Paragraph("1. Executive Summary & Architectural Overview", body_style)],
        [Paragraph("2. Project Blueprint: Comprehensive Directory & File Analysis", body_style)],
        [Paragraph("3. Feature 1: Authentication & Secure Session Pipeline", body_style)],
        [Paragraph("4. Feature 2: PDF Resume Text Extraction & Skills Parsing", body_style)],
        [Paragraph("5. Feature 3: Job Description Analyzer & 4-Tier Match Engine", body_style)],
        [Paragraph("6. Feature 4: Skill Gap Prioritization & Actionable Recommendations", body_style)],
        [Paragraph("7. Feature 5: AI-Driven Technical, STAR & Situational Interview Generation", body_style)],
        [Paragraph("8. Feature 6: Persistent Interview History & Question Mastery Tracker", body_style)],
        [Paragraph("9. Feature 7: Interview Readiness Dashboard & Skills Progress", body_style)],
        [Paragraph("10. Feature 8: Application Lifecycle Tracking with Automated Reminders", body_style)],
        [Paragraph("11. End-to-End System Communication Flowcharts", body_style)],
        [Paragraph("12. Top 15 Technical Interview Questions & High-Impact Answers", body_style)],
    ]
    t_toc = Table(toc_box, colWidths=[504])
    t_toc.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#ffffff')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
        ('LINEBELOW', (0,0), (-1,0), 1, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
    ]))
    story.append(t_toc)

    story.append(PageBreak())

    # ================= SECTION 1: ARCHITECTURE OVERVIEW =================
    story.append(Paragraph("1. Executive Summary & Architectural Overview", h1_style))
    story.append(Paragraph(
        "<b>ApplyWise – AI Internship Copilot</b> is a full-stack SaaS solution created to assist students and early-career developers in landing internships. "
        "The software combines client-side reactivity, secure RESTful Node.js micro-services, resilient document storage in MongoDB, and advanced AI cognitive services powered by the Google Gemini API. "
        "The platform eliminates guesswork by evaluating candidate resumes against live job requirements, discovering actionable skill gaps, simulating role-specific interviews, and managing deadline reminders.",
        body_style
    ))

    arch_diagram = """
+-----------------------------------------------------------------------------------------+
|                                CLIENT LAYER (React 18 + Vite)                           |
|  - AuthContext (JWT state, localStorage)         - ApiKeyContext (Custom/Env Gemini Key)|
|  - Centralized Axios Interceptors (/api)        - Tailwind Clean SaaS Layout            |
|  - Pages: Dashboard, Resume Vault, Matcher, Interview Prep & History, App Tracker       |
+-------------------------------------------+---------------------------------------------+
                                            | HTTP REST (JSON / Multipart Form-Data)
                                            v
+-----------------------------------------------------------------------------------------+
|                                SERVER LAYER (Node.js + Express)                         |
|  - Middleware: auth.js (JWT Bearer verify), upload.js (Multer PDF filter)               |
|  - Unified Static Hosting: Express serves client/dist in production                     |
|  - Services: geminiService.js (SDK orchestration), pdfService.js (Buffer parsing)       |
|  - Routes: /api/auth, /api/resumes, /api/analysis, /api/interview, /api/applications   |
+-----------------------+-----------------------------------------+-----------------------+
                        | Mongoose ODM                            | Official SDK Calls
                        v                                         v
+---------------------------------------+       +-----------------------------------------+
|            DATABASE LAYER             |       |            COGNITIVE AI LAYER           |
|            (MongoDB 8.x)              |       |        (Google Gemini 3.8/1.5)          |
|  - User (hashed auth credentials)     |       |  - extractSkillsFromResume()            |
|  - Resume (parsed text & skills)      |       |  - analyzeJobMatch() (4 score tiers)    |
|  - Analysis (score, gaps, bullets)    |       |  - generateInterviewQuestions()         |
|  - InterviewPrep (Q&A, practiced)     |       |    (Technical, STAR HR, Situational)    |
|  - Application (tracker & reminders)  |       +-----------------------------------------+
+---------------------------------------+
"""
    story.append(Table([[Paragraph(f"<pre>{arch_diagram}</pre>", code_style)]], colWidths=[504], style=[
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f1f5f9')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))

    story.append(Spacer(1, 10))
    story.append(Paragraph("Key Architectural Principles Implemented:", h2_style))
    story.append(Paragraph("• <b>Decoupled Client-Server Boundaries:</b> Frontend and backend are completely decoupled. Communication occurs exclusively over versionable JSON REST APIs.", bullet_style))
    story.append(Paragraph("• <b>Dual Production/Dev Flexibility:</b> In development, Vite provides sub-second Hot Module Replacement (HMR) with proxying. In production, Express hosts the compiled static bundle directly from <code>client/dist</code>, providing a unified single-port deployment.", bullet_style))
    story.append(Paragraph("• <b>Defensive AI Output Normalization:</b> LLM responses can sometimes include markdown backticks or preamble. ApplyWise enforces strict schema validation and sanitizes all Gemini output via a robust JSON extraction pipeline.", bullet_style))
    story.append(Paragraph("• <b>Zero Data Leakage:</b> Sensitive authentication tokens and custom API keys are passed through request headers and managed through environment variables (<code>.env</code>).", bullet_style))

    story.append(Spacer(1, 14))

    # ================= SECTION 2: PROJECT BLUEPRINT =================
    story.append(Paragraph("2. Project Blueprint: Comprehensive Directory & File Analysis", h1_style))
    story.append(Paragraph("The table below details every primary directory and file in the codebase, explaining its exact purpose and technical responsibility.", body_style))

    file_table_data = [
        [Paragraph("<b>File / Folder Path</b>", ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, textColor=colors.white)),
         Paragraph("<b>Layer</b>", ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, textColor=colors.white)),
         Paragraph("<b>Role & Technical Function</b>", ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, textColor=colors.white))],

        [Paragraph("<code>server/server.js</code>", code_style), Paragraph("Backend", body_style), Paragraph("Express initialization, database connection, CORS configuration, body parsing limits (10MB), static client/dist route fallback, and centralized error handling.", body_style)],
        [Paragraph("<code>server/config/db.js</code>", code_style), Paragraph("Database", body_style), Paragraph("Mongoose connection manager. Connects to local or MongoDB Atlas instances with connection timeouts and detailed logging.", body_style)],
        [Paragraph("<code>server/middleware/auth.js</code>", code_style), Paragraph("Security", body_style), Paragraph("JWT Bearer verification. Validates token signatures using HMAC SHA-256 and attaches decoded user claims (<code>id, email, name</code>) to <code>req.user</code>.", body_style)],
        [Paragraph("<code>server/middleware/upload.js</code>", code_style), Paragraph("File IO", body_style), Paragraph("Multer storage configuration. Enforces PDF file type verification (MIME + extension) and restricts file size to 10MB.", body_style)],
        [Paragraph("<code>server/services/pdfService.js</code>", code_style), Paragraph("Service", body_style), Paragraph("Binary buffer PDF extraction using <code>pdf-parse</code>. Cleans whitespace, removes non-printable characters, and counts pages.", body_style)],
        [Paragraph("<code>server/services/geminiService.js</code>", code_style), Paragraph("AI Core", body_style), Paragraph("Google Generative AI SDK client. Engineered prompts with strict JSON schema instructions, markdown stripping, and error fallback.", body_style)],
        [Paragraph("<code>server/models/*.js</code>", code_style), Paragraph("ODM", body_style), Paragraph("Five Mongoose models: <code>User</code> (pre-save bcrypt hash), <code>Resume</code>, <code>Analysis</code>, <code>InterviewPrep</code>, and <code>Application</code>.", body_style)],
        [Paragraph("<code>server/routes/*.js</code>", code_style), Paragraph("API", body_style), Paragraph("REST routes: <code>authRoutes</code>, <code>resumeRoutes</code>, <code>analysisRoutes</code>, <code>interviewRoutes</code>, and <code>applicationRoutes</code>.", body_style)],
        [Paragraph("<code>client/src/api/client.js</code>", code_style), Paragraph("HTTP Client", body_style), Paragraph("Custom Axios instance. Injects JWT and optional Gemini keys into headers. Handles 401 token expiration without interrupting login/register.", body_style)],
        [Paragraph("<code>client/src/context/*.jsx</code>", code_style), Paragraph("State", body_style), Paragraph("React Context providers: <code>AuthContext</code> (session, login, logout) and <code>ApiKeyContext</code> (dynamic Gemini key configuration).", body_style)],
        [Paragraph("<code>client/src/pages/*.jsx</code>", code_style), Paragraph("UI / Views", body_style), Paragraph("Seven core views: <code>Login</code>, <code>Register</code>, <code>Dashboard</code>, <code>ResumeManager</code>, <code>JobAnalyzer</code>, <code>InterviewPrep</code>, and <code>ApplicationTracker</code>.", body_style)],
    ]

    t_files = Table(file_table_data, colWidths=[130, 60, 314])
    t_files.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0f172a')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
    ]))
    story.append(t_files)

    story.append(PageBreak())

    # ================= SECTION 3: AUTHENTICATION =================
    story.append(Paragraph("3. Feature 1: Authentication & Secure Session Pipeline", h1_style))
    story.append(Paragraph(
        "User authentication provides secure data isolation so candidates only see their own resumes, evaluations, and applications. "
        "The authentication workflow utilizes password hashing with salt generation and stateless JSON Web Tokens.",
        body_style
    ))

    story.append(Paragraph("Detailed Internal Execution Workflow:", h2_style))
    story.append(Paragraph("1. <b>Registration Request:</b> The user submits their full name, email, and password from <code>Register.jsx</code>.", bullet_style))
    story.append(Paragraph("2. <b>Validation:</b> Both the frontend (real-time checklist) and backend (<code>validatePasswordCriteria()</code>) verify that the password has at least 8 characters, at least one digit (0-9), and at least one special character.", bullet_style))
    story.append(Paragraph("3. <b>Duplicate Guard:</b> <code>authRoutes.js</code> runs <code>User.findOne({ email: cleanEmail })</code>. If found, an HTTP 400 error is returned.", bullet_style))
    story.append(Paragraph("4. <b>Asynchronous Password Hashing:</b> When <code>new User(...).save()</code> executes, the Mongoose pre-save hook in <code>User.js</code> intercepts the document. It generates a 10-round bcrypt salt and replaces the plaintext password with the hash:", bullet_style))

    code_auth = """// server/models/User.js - Automatic Bcrypt Pre-save Hook
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});"""
    story.append(Table([[Paragraph(f"<pre>{code_auth}</pre>", code_style)]], colWidths=[504], style=[
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f1f5f9')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))

    story.append(Spacer(1, 6))
    story.append(Paragraph("5. <b>Token Signing & Delivery:</b> Upon registration or login, <code>signToken()</code> generates a signed JWT containing <code>{ id, email, name }</code> with a 7-day expiration time.", bullet_style))
    story.append(Paragraph("6. <b>Client Storage & Synchronization:</b> <code>AuthContext.jsx</code> captures the token and profile object, persisting them into <code>localStorage</code> under <code>applywise_token</code> and <code>applywise_user</code>.", bullet_style))
    story.append(Paragraph("7. <b>Automated Interception:</b> Every subsequent outgoing HTTP call from <code>client.js</code> reads this token and injects <code>Authorization: Bearer &lt;token&gt;</code> into the HTTP headers.", bullet_style))
    story.append(Paragraph("8. <b>Route Protection:</b> Protected endpoints invoke <code>authMiddleware</code>, which verifies the token signature against <code>process.env.JWT_SECRET</code> before routing reaches controllers.", bullet_style))

    story.append(Spacer(1, 14))

    # ================= SECTION 4: RESUME VAULT & PDF PARSING =================
    story.append(Paragraph("4. Feature 2: PDF Resume Text Extraction & Skills Parsing", h1_style))
    story.append(Paragraph(
        "The Resume Vault handles candidate document ingestion. When a user uploads a PDF, the system extracts the raw text in binary form, "
        "processes it through an AI skills parser, and maintains an active document state.",
        body_style
    ))

    story.append(Paragraph("Step-by-Step Processing Pipeline:", h2_style))
    story.append(Paragraph("1. <b>File Selection:</b> The user drops or selects a PDF file in <code>ResumeManager.jsx</code>. The frontend validates the <code>application/pdf</code> MIME type and verifies that the file size is under 10MB.", bullet_style))
    story.append(Paragraph("2. <b>Multipart Streaming:</b> The file is uploaded via <code>FormData</code> to <code>POST /api/resumes/upload</code>. The Express route utilizes Multer middleware (<code>upload.single('resume')</code>) to write the file to the local <code>uploads/</code> directory with a randomized collision-resistant timestamp name.", bullet_style))
    story.append(Paragraph("3. <b>Buffer Parsing:</b> <code>pdfService.js</code> reads the file buffer using the <code>pdf-parse</code> library, extracting text streams across all pages:", bullet_style))

    code_pdf = """// server/services/pdfService.js - Robust Text Ingestion
const extractTextFromPDF = async (filePath) => {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdf(dataBuffer);
  const cleanedText = data.text
    .replace(/\\r\\n/g, '\\n')
    .replace(/[ \\t]+/g, ' ')
    .replace(/\\n{3,}/g, '\\n\\n')
    .trim();
  return { text: cleanedText, numPages: data.numpages || 1, charCount: cleanedText.length };
};"""
    story.append(Table([[Paragraph(f"<pre>{code_pdf}</pre>", code_style)]], colWidths=[504], style=[
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f1f5f9')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))

    story.append(Spacer(1, 6))
    story.append(Paragraph("4. <b>Automated Cognitive Skill Extraction:</b> If a Gemini API key is configured, <code>extractSkillsFromResume()</code> sends the first 10,000 characters of the resume text to Gemini with a specialized technical recruiter prompt. Gemini returns an array of detected technical skills and a 2-3 sentence executive summary.", bullet_style))
    story.append(Paragraph("5. <b>Active Flag Management:</b> Before inserting the new record, <code>Resume.updateMany({ user: req.user.id }, { isActive: false })</code> ensures only the most recent resume is marked active.", bullet_style))
    story.append(Paragraph("6. <b>Persistence:</b> A new <code>Resume</code> document is persisted in MongoDB with file size, parsed skills, summary, and extracted raw text.", bullet_style))

    story.append(PageBreak())

    # ================= SECTION 5: JOB MATCH ENGINE =================
    story.append(Paragraph("5. Feature 3: Job Description Analyzer & 4-Tier Match Engine", h1_style))
    story.append(Paragraph(
        "The Job Description Analyzer is the core matching component of ApplyWise. Rather than simple keyword matching, "
        "it uses Gemini prompt engineering to evaluate the candidate across four distinct competency dimensions.",
        body_style
    ))

    score_tiers_data = [
        [Paragraph("<b>Score Dimension</b>", ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, textColor=colors.white)),
         Paragraph("<b>Weight & Evaluation Criteria</b>", ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, textColor=colors.white)),
         Paragraph("<b>Candidate Impact</b>", ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, textColor=colors.white))],
        [Paragraph("<b>Technical Skills</b>", body_style), Paragraph("Alignment between candidate's languages, frameworks, and developer tools vs job requirements.", body_style), Paragraph("Determines basic technical feasibility for coding rounds.", body_style)],
        [Paragraph("<b>Projects & Experience</b>", body_style), Paragraph("Relevance of past internships, hackathon projects, academic projects, and open-source work.", body_style), Paragraph("Validates real-world application of theoretical knowledge.", body_style)],
        [Paragraph("<b>Soft Skills & Culture</b>", body_style), Paragraph("Demonstrated teamwork, communication, leadership, and problem-solving examples.", body_style), Paragraph("Predicts candidate success in collaborative engineering environments.", body_style)],
        [Paragraph("<b>Requirements & Education</b>", body_style), Paragraph("Degree level, major alignment, academic coursework, and graduation date constraints.", body_style), Paragraph("Ensures eligibility under standard internship requirements.", body_style)],
    ]
    t_tiers = Table(score_tiers_data, colWidths=[120, 240, 144])
    t_tiers.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0f172a')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
    ]))
    story.append(t_tiers)

    story.append(Spacer(1, 10))
    story.append(Paragraph("Prompt Engineering & Structured JSON Enforcement:", h2_style))
    story.append(Paragraph(
        "To ensure reliable, programmatic JSON parsing, <code>analyzeJobMatch()</code> uses targeted system framing: "
        "<i>'You are a senior technical hiring manager and internship career coach. Return ONLY a valid JSON object strictly adhering to this structure...'</i> "
        "The model produces an overall <code>matchScore</code> (0-100), the 4 breakdown scores, a <code>summaryVerdict</code>, an array of <code>matchedSkills</code>, "
        "and prioritized <code>missingSkills</code>.",
        body_style
    ))

    code_parse = """// server/services/geminiService.js - Defensive JSON Extraction
const parseGeminiJSON = (rawText) => {
  let clean = rawText.trim();
  if (clean.startsWith('```json')) {
    clean = clean.replace(/^```json\\s*/i, '').replace(/```\\s*$/i, '');
  } else if (clean.startsWith('```')) {
    clean = clean.replace(/^```\\s*/, '').replace(/```\\s*$/i, '');
  }
  return JSON.parse(clean.trim());
};"""
    story.append(Table([[Paragraph(f"<pre>{code_parse}</pre>", code_style)]], colWidths=[504], style=[
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f1f5f9')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))

    story.append(Spacer(1, 14))

    # ================= SECTION 6: SKILL GAP & RECOMMENDATIONS =================
    story.append(Paragraph("6. Feature 4: Skill Gap Prioritization & Actionable Recommendations", h1_style))
    story.append(Paragraph(
        "Rather than simply showing what a candidate lacks, ApplyWise categorizes missing qualifications into an actionable 3-tier hierarchy "
        "and generates targeted recommendations for bridging those gaps:",
        body_style
    ))

    story.append(Paragraph("• <b>Critical Gaps:</b> Hard prerequisite skills (e.g., Docker, SQL, TypeScript) without which candidate resumes are typically screened out. The system provides immediate study suggestions.", bullet_style))
    story.append(Paragraph("• <b>Important Gaps:</b> Frameworks or testing tools (e.g., Jest, Redis, CI/CD) that frequently appear in interview discussions. The system suggests mini-projects to demonstrate familiarity.", bullet_style))
    story.append(Paragraph("• <b>Nice-to-Have Gaps:</b> Secondary tools or cloud platforms (e.g., Kubernetes, AWS Lambdas, Terraform) that set candidates apart but are rarely mandatory for interns.", bullet_style))
    story.append(Paragraph("• <b>Resume Bullet Generator:</b> Gemini generates 3 to 4 tailored, quantified resume bullet points written in the Google 'XYZ Formula' (Accomplished [X] as measured by [Y] by doing [Z]). Candidates can adapt these into their existing resumes to improve ATS matching.", bullet_style))

    story.append(PageBreak())

    # ================= SECTION 7: INTERVIEW PREP =================
    story.append(Paragraph("7. Feature 5: AI-Driven Technical, STAR & Situational Interview Generation", h1_style))
    story.append(Paragraph(
        "The Interview Preparation module simulates what a real engineering manager and recruiter would ask the candidate during technical and behavioral rounds.",
        body_style
    ))

    story.append(Paragraph("Question Synthesis Categories:", h2_style))
    story.append(Paragraph("1. <b>Five Technical Questions:</b> Tailored to the languages, architectures, and data stores listed in the job description. Each technical item contains:", bullet_style))
    story.append(Paragraph("   - <code>question</code>: The precise question asked by interviewers.", bullet_style))
    story.append(Paragraph("   - <code>category</code>: e.g. Data Structures, React / Frontend, Distributed Systems, SQL.", bullet_style))
    story.append(Paragraph("   - <code>difficulty</code>: Categorized as Easy, Medium, or Hard based on role level.", bullet_style))
    story.append(Paragraph("   - <code>keyConcepts</code>: 2 to 4 technical concepts tested in the answer.", bullet_style))
    story.append(Paragraph("   - <code>sampleAnswerOutline</code>: A model architectural outline the candidate can structure their answer around.", bullet_style))
    story.append(Paragraph("2. <b>Four Behavioral & HR Questions:</b> Focuses on the candidate's past collaboration, handling ambiguity, resolving conflicts, and motivation.", bullet_style))
    story.append(Paragraph("   - <code>purpose</code>: Explains the underlying signal the recruiter is listening for.", bullet_style))
    story.append(Paragraph("   - <code>starTip</code>: Concrete breakdown on structuring the Situation, Task, Action, and Result.", bullet_style))
    story.append(Paragraph("   - <code>sampleResponseGuidance</code>: Model talking points and storytelling anchors.", bullet_style))
    story.append(Paragraph("3. <b>Three Situational Role Scenarios:</b> Realistic workplace challenges an intern will encounter (e.g., broken production build, conflicting requirements, unblocking themselves).", bullet_style))
    story.append(Paragraph("4. <b>Four Role-Specific Success Tips:</b> Actionable tactics to stand out during the interview loop.", bullet_style))

    story.append(Spacer(1, 14))

    # ================= SECTION 8: INTERVIEW HISTORY & MASTERY =================
    story.append(Paragraph("8. Feature 6: Persistent Interview History & Question Mastery Tracker", h1_style))
    story.append(Paragraph(
        "To enable ongoing practice across multiple job roles, ApplyWise persists every generated interview kit in MongoDB under <code>InterviewPrep.js</code>.",
        body_style
    ))

    story.append(Paragraph("Interactive Practice & State Synchronization:", h2_style))
    story.append(Paragraph("• <b>Role-Based History:</b> Users can switch to the 'Saved History' tab in <code>InterviewPrep.jsx</code>, filter by company or job title, and review past question sets.", bullet_style))
    story.append(Paragraph("• <b>Mastery Toggle Endpoint:</b> Each question card includes a checkmark button wired to <code>PATCH /api/interview/:id/toggle-question</code>. When clicked, the backend toggles the question string in the <code>practicedQuestions</code> array:", bullet_style))

    code_mastery = """// server/routes/interviewRoutes.js - Toggle Practice Checkmark
router.patch('/:id/toggle-question', async (req, res) => {
  const { question } = req.body;
  const prep = await InterviewPrep.findOne({ _id: req.params.id, user: req.user.id });
  const existsIndex = prep.practicedQuestions.indexOf(question);
  if (existsIndex > -1) {
    prep.practicedQuestions.splice(existsIndex, 1);
  } else {
    prep.practicedQuestions.push(question);
  }
  await prep.save();
  return res.json({ practicedQuestions: prep.practicedQuestions });
});"""
    story.append(Table([[Paragraph(f"<pre>{code_mastery}</pre>", code_style)]], colWidths=[504], style=[
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f1f5f9')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))

    story.append(Spacer(1, 6))
    story.append(Paragraph("• <b>Visual Feedback:</b> Practiced cards update with an emerald border and checkmark badge, and the role's progress bar (e.g. <i>'5 of 12 questions practiced (42%)'</i>) updates in real-time.", bullet_style))
    story.append(Paragraph("• <b>One-Click Guide Export:</b> Candidates can copy the entire preparation kit to their clipboard formatted as markdown/text with a single click.", bullet_style))

    story.append(PageBreak())

    # ================= SECTION 9: INTERVIEW READINESS DASHBOARD =================
    story.append(Paragraph("9. Feature 7: Interview Readiness Dashboard & Skills Progress", h1_style))
    story.append(Paragraph(
        "The Interview Readiness Dashboard aggregates data from across the user's account to give candidates clear visibility into their preparation status.",
        body_style
    ))

    story.append(Paragraph("Metrics Aggregated by <code>GET /api/interview/readiness</code>:", h2_style))
    story.append(Paragraph("1. <b>Readiness Score (%):</b> Calculated dynamically as <code>Math.round((practicedCount / totalQuestions) * 100)</code> across all generated interview preps.", bullet_style))
    story.append(Paragraph("2. <b>Mastered Skills Set:</b> Combines skills detected on the active resume with technical concepts extracted from questions the candidate has marked as practiced. Displayed as green verified badges.", bullet_style))
    story.append(Paragraph("3. <b>Target Focus Areas:</b> Extracted from missing skills identified in the candidate's job match analyses that have not yet been marked as mastered. Displayed as amber focus tags.", bullet_style))
    story.append(Paragraph("4. <b>Recent Roles Prepared:</b> Displays quick-access cards with preparation progress bars, allowing candidates to resume practicing with one click.", bullet_style))

    story.append(Spacer(1, 14))

    # ================= SECTION 10: APPLICATION TRACKER & REMINDERS =================
    story.append(Paragraph("10. Feature 8: Application Lifecycle Tracking with Automated Reminders", h1_style))
    story.append(Paragraph(
        "The Application Tracker helps candidates organize their internship applications across the complete hiring funnel: "
        "<b>Applied -> Interview -> Shortlisted -> Rejected</b>, enhanced with scheduled reminder dates.",
        body_style
    ))

    story.append(Paragraph("Key Workflow Capabilities:", h2_style))
    story.append(Paragraph("• <b>Quick Pipeline Transitions:</b> Candidates can update an application's stage directly via an inline status dropdown, triggering <code>PATCH /api/applications/:id/status</code>.", bullet_style))
    story.append(Paragraph("• <b>Integrated Reminders Engine:</b> Applications support an <code>interviewDate</code> and a <code>followUpDate</code> with optional notes (e.g. <i>'Email recruiter for decision'</i>).", bullet_style))
    story.append(Paragraph("• <b>Automated Urgency Tiers:</b> <code>GET /api/applications/reminders</code> calculates the urgency level for upcoming dates against the current date:", bullet_style))

    reminders_table_data = [
        [Paragraph("<b>Urgency Tier</b>", ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, textColor=colors.white)),
         Paragraph("<b>Date Comparison</b>", ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, textColor=colors.white)),
         Paragraph("<b>Visual Badge & Dashboard Behavior</b>", ParagraphStyle('TH', fontName='Helvetica-Bold', fontSize=8.5, textColor=colors.white))],
        [Paragraph("<b>Overdue</b>", body_style), Paragraph("Date is earlier than the start of today.", body_style), Paragraph("Red badge. Placed at the top of the dashboard reminder banner to prompt immediate action.", body_style)],
        [Paragraph("<b>Today</b>", body_style), Paragraph("Date matches current calendar day.", body_style), Paragraph("Amber badge. Warns candidate of scheduled interview or follow-up due today.", body_style)],
        [Paragraph("<b>Upcoming</b>", body_style), Paragraph("Date occurs within the next 7 calendar days.", body_style), Paragraph("Blue/slate badge. Helps candidates plan ahead for technical rounds.", body_style)],
    ]
    t_rem = Table(reminders_table_data, colWidths=[100, 180, 224])
    t_rem.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0f172a')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
    ]))
    story.append(t_rem)

    story.append(Spacer(1, 10))
    story.append(Paragraph("• <b>Reminders Filter Tab:</b> A dedicated 'Reminders' tab in <code>ApplicationTracker.jsx</code> isolates records with active dates, allowing candidates to view all upcoming commitments at a glance.", bullet_style))

    story.append(PageBreak())

    # ================= SECTION 11: SYSTEM FLOWCHARTS =================
    story.append(Paragraph("11. End-to-End System Communication Flowcharts", h1_style))
    story.append(Paragraph("The diagrams below show step-by-step data movement through the system across common user journeys.", body_style))

    flowchart_match = """[Candidate in Browser]
      |
      | 1. Selects Resume & Enters Job Title + Job Description
      v
[React Component: JobAnalyzer.jsx]
      |
      | 2. axios.post('/api/analysis', { resumeId, jobTitle, company, jobDescription })
      v
[Axios Interceptor: client.js] --> Injects 'Bearer <jwt>' & 'x-gemini-api-key'
      |
      | 3. HTTP POST request
      v
[Express Router: analysisRoutes.js]
      |
      | 4. authMiddleware: verifies JWT signature & extracts req.user.id
      v
[MongoDB Query] --> Fetches active Resume document & extractedText
      |
      | 5. Calls analyzeJobMatch(resumeText, jobTitle, jobDescription, customApiKey)
      v
[Google Gemini API: @google/generative-ai]
      |
      | 6. Generates JSON: matchScore (0-100), 4 breakdown tiers, gaps, bullets
      v
[Service: geminiService.js] --> parseGeminiJSON() strips markdown & validates schema
      |
      | 7. Creates & saves new Analysis document in MongoDB
      v
[MongoDB Analysis Collection]
      |
      | 8. Returns 201 Created with JSON payload
      v
[React UI: JobAnalyzer.jsx] --> Updates ScoreMeter, Gap priority chips, & Recommendations"""

    story.append(Paragraph("Flowchart A: Job Match & Skill Gap Analysis Workflow", h2_style))
    story.append(Table([[Paragraph(f"<pre>{flowchart_match}</pre>", code_style)]], colWidths=[504], style=[
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))

    story.append(Spacer(1, 12))

    flowchart_interview = """[Candidate in Browser]
      |
      | 1. Inputs Job Description or transfers analyzed role from Job Analyzer
      v
[React Component: InterviewPrep.jsx]
      |
      | 2. POST /api/interview/generate
      v
[geminiService.js: generateInterviewQuestions()]
      |
      | 3. Synthesizes 5 Technical, 4 STAR Behavioral, 3 Situational Questions & Tips
      v
[MongoDB: InterviewPrep Collection] --> Saves document with empty practicedQuestions: []
      |
      | 4. Displays interactive questions with expandable model answer outlines
      v
[Candidate Clicks 'Mark as Practiced' Button]
      |
      | 5. PATCH /api/interview/:id/toggle-question { question: "Explain event loop" }
      v
[Express Router: interviewRoutes.js]
      |
      | 6. Adds question string to practicedQuestions array in MongoDB
      v
[Dashboard & Readiness Engine: GET /api/interview/readiness]
      |
      | 7. Recalculates Readiness Score % and surfaces mastered concepts on Dashboard!"""

    story.append(Paragraph("Flowchart B: Interview Simulation & Practice Mastery Workflow", h2_style))
    story.append(Table([[Paragraph(f"<pre>{flowchart_interview}</pre>", code_style)]], colWidths=[504], style=[
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))

    story.append(PageBreak())

    # ================= SECTION 12: INTERVIEW QUESTIONS & ANSWERS =================
    story.append(Paragraph("12. Top 15 Technical Interview Questions & High-Impact Answers", h1_style))
    story.append(Paragraph(
        "Below are realistic technical interview questions focused on the implementation details and architecture of this project.",
        body_style
    ))

    qa_list = [
        (
            "Q1: How does your application handle authentication and session security?",
            "Answer: We use a stateless JSON Web Token (JWT) architecture. When a candidate registers or logs in, their password is verified against a 10-round salted bcrypt hash stored in MongoDB. Upon verification, the server generates an HMAC SHA-256 signed JWT containing non-sensitive claims (user id, email, name). The client stores this in localStorage and attaches it via Axios request interceptors as an Authorization: Bearer <token> header. Protected routes verify this token using authMiddleware. Expired sessions trigger graceful redirects to login without interrupting public auth forms."
        ),
        (
            "Q2: How do you extract readable text from uploaded PDF resumes?",
            "Answer: We use Multer to safely accept multipart/form-data PDF uploads up to 10MB, validating both MIME types and file extensions. When received, pdfService reads the file buffer using the pdf-parse library, extracting pure text streams across all pages while stripping excessive linebreaks and whitespace. If Gemini is configured, we pass this text to extractSkillsFromResume to identify candidate competencies, which are saved in MongoDB alongside the raw extracted text."
        ),
        (
            "Q3: How do you guarantee that Gemini API outputs valid JSON instead of conversational text?",
            "Answer: We employ three layers of defense. First, prompt engineering strictly commands: 'Return ONLY a valid JSON object strictly adhering to this schema. Do not include markdown wrappers or preamble.' Second, parseGeminiJSON() uses regex to strip markdown code blocks (```json ... ```) and whitespace. Third, the string is parsed inside a try-catch block with helpful error logging, ensuring the server handles unexpected formats cleanly."
        ),
        (
            "Q4: How does the Job Description Analyzer calculate the match score?",
            "Answer: Instead of basic keyword counts, ApplyWise decomposes competency into four weighted dimensions: Technical Skills (languages/frameworks), Projects & Experience (relevance of coursework/projects), Soft Skills & Culture (communication, leadership), and Education & Requirements (degree, graduation timeline). Gemini assesses the resume against the job description across each tier (0-100), outputs an overall weighted matchScore, and provides an executive summary verdict explaining the candidate's alignment."
        ),
        (
            "Q5: How does the application identify and categorize skill gaps?",
            "Answer: The analyzeJobMatch service prompts Gemini to identify missing requirements and categorize each into Critical, Important, or Nice-to-have. Critical gaps are core prerequisites that cause candidate drop-off; Important gaps are expected competencies; Nice-to-have gaps are differentiators. For each gap, Gemini generates a concrete bridging recommendation (e.g. building a specific project or studying documentation) and tailored resume bullets written using the Google XYZ formula."
        ),
        (
            "Q6: How does the Interview Readiness Dashboard calculate progress?",
            "Answer: The GET /api/interview/readiness route aggregates data across all user InterviewPrep documents. It sums total questions and counts how many have been marked as practiced via the PATCH toggle-question endpoint. The readiness score is calculated as (practicedCount / totalQuestions) * 100. It also collects mastered concepts from practiced questions and active resume skills, and compares them against gaps from Analysis documents to show mastered skills vs focus areas."
        ),
        (
            "Q7: How do application reminders work?",
            "Answer: Each Application document includes optional interviewDate, followUpDate, and followUpNote fields. The GET /api/applications/reminders endpoint compares these timestamps against startOfToday and endOfToday. Dates earlier than today are marked 'overdue'; dates matching today are marked 'today'; dates within the next 7 days are marked 'upcoming'. These are displayed in a reminder banner on the Dashboard and in a Reminders tab in the Application Tracker."
        ),
        (
            "Q8: How is the React client structured and how does state management work?",
            "Answer: The client is built with React 18, Vite, and Tailwind CSS. State is managed using React Context for global concerns: AuthContext manages user credentials and token validation, while ApiKeyContext manages optional custom Gemini keys. View-specific state uses useState and useEffect hooks. Navigation is handled by React Router v7 with a ProtectedLayout wrapper that redirects unauthenticated requests."
        ),
        (
            "Q9: How did you implement single-port deployment in Express?",
            "Answer: In development, Vite runs on port 5173 with proxy rules forwarding /api to Express on port 5000. In production, we run npm run build to compile the React app into client/dist. In server.js, express.static serves client/dist, and a wildcard GET handler (app.get('*')) serves index.html for all non-API paths, enabling single-port hosting on port 5000."
        ),
        (
            "Q10: Why MongoDB and Mongoose for this application?",
            "Answer: Resume data, job evaluations, and interview guides are document-oriented and vary in shape (e.g., dynamic numbers of questions, skill arrays, and bullet points). MongoDB's schema flexibility is well-suited for nested JSON structures. Mongoose provides schema validation, pre-save hooks (like bcrypt password hashing), and indexed foreign-key references (ref: 'User', ref: 'Resume')."
        ),
        (
            "Q11: How do Axios interceptors enhance security and reliability?",
            "Answer: In client.js, request interceptors automatically attach the Bearer token and custom x-gemini-api-key header to every outgoing request. The response interceptor monitors for 401 Unauthorized responses. If an active session token expires, it clears storage and redirects to /login?expired=1. Importantly, we exclude /auth/login and /auth/register from this redirect so form validation errors display cleanly."
        ),
        (
            "Q12: What role do Mongoose pre-save hooks play in password security?",
            "Answer: In User.js, the pre-save hook runs before .save() writes to MongoDB. It checks this.isModified('password') so unchanged passwords aren't re-hashed during profile edits. If modified, it generates a 10-round bcrypt salt and hashes the plaintext password, ensuring unhashed passwords are never stored in the database."
        ),
        (
            "Q13: How does the application prevent CORS issues?",
            "Answer: We use the cors middleware on the Express server (app.use(cors())), allowing cross-origin calls during development. In addition, Vite's proxy configuration forwards all /api requests from localhost:5173 to localhost:5000, eliminating browser cross-origin preflight errors during local development."
        ),
        (
            "Q14: How does ApplyWise enforce the password security requirements?",
            "Answer: We enforce password requirements on both client and server. In Register.jsx, regular expressions test length (>=8), digits (/[0-9]/), and special characters (/[!@#$%^&*...]/), rendering a real-time visual checklist and disabling submission until all criteria pass. On the server, authRoutes.js runs validatePasswordCriteria() before creating the user, ensuring API requests cannot bypass the rules."
        ),
        (
            "Q15: If you had to scale this platform to 100,000 active students, what would you change?",
            "Answer: 1) Move PDF storage from local disk to S3/Cloud Storage with presigned URLs. 2) Move PDF parsing and Gemini calls to background worker queues (e.g., BullMQ with Redis) so long AI calls don't hold Express connections. 3) Cache common interview questions and role benchmarks in Redis. 4) Add rate limiting on API endpoints with express-rate-limit. 5) Deploy the frontend to a global CDN (Cloudflare/Vercel) and containerize Express on Kubernetes."
        ),
    ]

    for q, a in qa_list:
        story.append(Paragraph(f"<b>{q}</b>", h2_style))
        story.append(Paragraph(a, body_style))
        story.append(Spacer(1, 4))

    # Build the document
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF successfully generated: {filename}")

if __name__ == "__main__":
    out_file = "c:\\Users\\tanis\\Desktop\\job portal\\ApplyWise_Codebase_Architecture_and_Interview_Guide.pdf"
    build_pdf(out_file)
