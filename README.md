# Lexforge Conflict Compass

MASTER DEVELOPMENT PROMPT — LEXFORGE



Act as a principal software architect, senior full-stack developer, AI systems engineer, legal-tech specialist, database architect, cybersecurity engineer, and premium SaaS product designer.



Your task is to BUILD, IMPLEMENT, TEST, AND DELIVER a complete, functional, hackathon-ready web application.



Do not merely provide code snippets, a development plan, a landing page, or a static frontend prototype.



Build the actual application with interconnected workflows, persistent storage, backend functionality, evidence retrieval, citation verification, conflict detection, technical architecture generation, policy generation, amendment simulation, and report export.



PROJECT IDENTITY



Application: LEXFORGE



Full title: LexForge — Cross-Jurisdictional Regulatory Conflict Resolver



Tagline: Resolve Regulatory Conflicts. Engineer Global Compliance.



Product category: AI-powered LegalTech / Regulatory Intelligence / Compliance Engineering SaaS.



Primary objective:



Help global enterprises investigate overlapping regulatory obligations, identify genuine legal conflicts, distinguish potential regulatory tensions from established conflicts, and engineer technically defensible compliance architectures.



Every legal claim must be grounded in exact statutory text retrieved from the configured legal corpus.



Fabricated legal citations are strictly prohibited.



The application must never claim to guarantee legal compliance or replace qualified legal counsel.



---



1. DEVELOPMENT PRINCIPLES



Follow these rules throughout development:



1. Build a complete working application, not just a visual prototype.

2. Connect every major page to actual application functionality.

3. Use persistent database storage wherever available.

4. Never hardcode fake production analysis results.

5. Clearly distinguish demonstration data from authentic uploaded legal documents.

6. Never fabricate statutory sections, quotations, obligations, or deadlines.

7. Never claim an AI agent executed an operation unless it actually executed.

8. Verify citations programmatically before displaying them as verified.

9. Preserve mandatory statutory rights.

10. Do not silently ignore failed operations.

11. Provide understandable error messages and recovery options.

12. Maintain analysis history and version history.

13. Prioritize functional reliability over decorative UI.

14. Test important workflows before declaring completion.



If a feature cannot be implemented because an external service or credential is unavailable, provide a transparent fallback and explain the limitation.



Do not create fake success messages.



2. TECHNOLOGY STACK



Use:



- React

- TypeScript

- Vite

- Tailwind CSS

- Reusable component architecture

- Supabase Authentication

- Supabase PostgreSQL

- Supabase Storage

- Supabase Edge Functions

- Gemini API through secure server-side integration

- React Flow for architecture visualization

- Lucide React icons

- PDF, DOCX, TXT and CSV document processing

- PostgreSQL full-text search

- Optional vector retrieval when supported

- A suitable PDF generation library



Technical requirements:



- Strict TypeScript typing.

- Input validation.

- Reusable services and components.

- Centralized error handling.

- Secure environment variables.

- Proper database relationships.

- Responsive design.

- Accessible UI components.



Never expose Gemini API keys, Supabase service-role keys, or other secrets in frontend code.



If Supabase credentials are unavailable, implement a clearly labelled local demonstration mode using persistent browser storage.



Local demonstration storage must never be represented as multi-user server-side persistence.



Do not invent successful Supabase integration when credentials are missing.



3. VISUAL DESIGN SYSTEM



Create a premium enterprise-grade legal-tech interface.



Design direction:



- Deep navy background: #101B33

- Charcoal surfaces.

- Electric blue accents: #3867E8

- Electric cyan highlights.

- Subtle violet accents.

- White typography.

- Muted grey secondary text.

- Professional gradients.

- Subtle shadows.

- Carefully used glass effects.

- Consistent spacing and typography.

- Smooth, restrained transitions.



Avoid:



- Generic chatbot layouts.

- Excessive animations.

- Oversized decorative elements.

- Unnecessary empty cards.

- Cluttered dashboards.

- Fake analytics.

- Non-functional buttons.



The application must look like a professional enterprise compliance engineering platform.



Support desktop, tablet, and mobile.



Create a distinctive LexForge logo combining:



- Legal scales.

- Interconnected nodes.

- Engineering-inspired geometry.



4. APPLICATION NAVIGATION



Implement a functional sidebar with:



1. Overview

2. New Analysis

3. Regulatory Corpus

4. Conflict Matrix

5. Architecture Studio

6. Policy Generator

7. Amendment Simulator

8. Analysis History

9. Mandatory Rights Registry

10. Reports

11. Settings



Each navigation item must open its actual corresponding module.



Create a professional header containing:



- LexForge branding.

- Global search.

- Notification area.

- User profile.

- Current operating mode indicator.

- Backend and AI service status.



Include a landing page with a clear explanation of the product and a functional entry into the application.



5. DASHBOARD



Create a regulatory intelligence command center.



Display database-driven statistics:



- Total analyses.

- Uploaded regulatory documents.

- Active regulatory frameworks.

- Detected conflicts.

- Critical unresolved conflicts.

- Verified statutory provisions.

- Pending compliance requirements.

- Simulated amendments.

- Overall compliance readiness.



Include:



- Recent analysis activity.

- Regulatory risk distribution.

- Conflict severity distribution.

- Jurisdiction comparison.

- Recent simulated regulatory changes.

- Agent execution activity.

- Quick action: Start New Analysis.

- Quick action: Upload Legal Document.

- Quick action: Load Interactive Demo.



All statistics must come from actual stored records.



When no data exists, display meaningful empty states instead of arbitrary numbers.



Display this warning prominently:



"LEXFORGE DISCLAIMER



LexForge provides AI-assisted regulatory research and compliance-engineering drafts for informational and technical planning purposes only. Its outputs are not formal legal advice, legal opinions, or a substitute for qualified legal counsel.



Regulatory applicability, interpretation, jurisdictional conflicts, and proposed technical controls must be reviewed by qualified legal professionals before implementation.



All legal claims must be supported by verifiable statutory evidence from the configured regulatory corpus. Where sufficient evidence is unavailable, the system must explicitly identify the limitation.



LexForge does not authorize the removal, weakening, or circumvention of mandatory statutory rights or legal obligations."



6. NEW PRODUCT FEATURE ANALYSIS



Create a multi-step product analysis wizard.



STEP A — PRODUCT INFORMATION



Fields:



- Product name.

- Product description.

- Industry.

- Business purpose.

- Product category.



STEP B — FEATURE INFORMATION



Fields:



- Feature name.

- Detailed feature description.

- Data collected.

- Data processed.

- Data stored.

- Data sharing arrangements.

- Data storage locations.

- Processing locations.

- Cross-border data transfers.

- Third-party integrations.

- User categories.

- Data subjects.

- Applicable business operations.

- Retention requirements.

- Additional technical requirements.



STEP C — JURISDICTIONS



Support multiple selections:



- European Union.

- India.

- United States.

- United Kingdom.

- Singapore.

- Custom jurisdiction.



STEP D — REGULATORY FRAMEWORKS



Allow selection of frameworks available in the uploaded legal corpus.



Never assume a framework applies merely because a user selects a jurisdiction.



Determine applicability using retrieved evidence and mark uncertainty where appropriate.



STEP E — REVIEW AND SUBMIT



Show a summary of the product specification.



Provide the primary action:



"INITIATE REGULATORY ANALYSIS"



On submission:



1. Validate all required fields.

2. Save the product.

3. Save its feature specification.

4. Create a persistent analysis record.

5. Launch the analysis workflow.

6. Record agent execution statuses.

7. Save retrieved evidence.

8. Verify citations.

9. Generate findings.

10. Save results and analysis versions.



Show progress and meaningful errors.



7. MULTI-AGENT AI ENGINE



Implement eight modular agents with separate responsibilities and structured JSON outputs.



These must be actual backend processing stages, not eight decorative labels.



If Gemini is configured, use it for appropriate reasoning tasks through secure server-side functions.



If Gemini is unavailable, use deterministic analysis and explicitly label outputs as:



"SIMULATED ANALYSIS — AI PROVIDER NOT CONFIGURED."



Never pretend deterministic results are real independent AI conclusions.



AGENT 1 — PRODUCT INTELLIGENCE AGENT



Responsibilities:



- Understand product functionality.

- Extract data-processing activities.

- Identify stakeholders.

- Map data flows.

- Identify jurisdictions.

- Identify third-party access.

- Identify regulatory exposure.



Output:



Structured product specification and data-flow model.



AGENT 2 — REGULATORY RESEARCH AGENT



Responsibilities:



- Search uploaded legal documents.

- Retrieve relevant statutory sections.

- Extract exact statutory wording.

- Identify applicable obligations and rights.

- Preserve document identity.

- Preserve section identifiers.

- Preserve page numbers and version information.



Only return evidence that exists in the corpus.



AGENT 3 — JURISDICTIONAL ANALYSIS AGENT



Responsibilities:



- Compare relevant provisions across jurisdictions.

- Identify overlapping obligations.

- Examine applicability conditions.

- Identify exceptions when supported by evidence.

- Distinguish ordinary regulatory differences from potential tensions.

- Identify uncertain jurisdictional scope.



AGENT 4 — LEGAL CONFLICT DETECTION AGENT



Responsibilities:



- Compare retrieved statutory requirements.

- Determine whether simultaneous compliance may be impossible.

- Identify direct and conditional conflicts.

- Distinguish operational difficulties from genuine incompatibility.

- Explain why provisions interact.

- Assign severity.

- Identify unresolved legal questions.



Never classify two different obligations as a proven conflict merely because they differ.



AGENT 5 — COMPLIANCE ARCHITECT AGENT



Responsibilities:



Design technical solutions addressing verified obligations and identified conflicts.



Consider:



- Regional storage.

- Regional processing.

- Data segregation.

- Encryption.

- Identity and access management.

- Role-based access control.

- Audit logging.

- Federated audit architecture.

- Data minimization.

- Retention controls.

- Deletion workflows.

- Secure cross-border access.



Each control must reference supporting statutory evidence.



AGENT 6 — POLICY GENERATION AGENT



Responsibilities:



Generate formal compliance engineering specifications.



Include:



- Data governance.

- Collection rules.

- Processing rules.

- Storage rules.

- Retention and deletion.

- User access and correction.

- Security.

- Audit.

- Breach notification.

- Cross-border transfers.

- Mandatory rights.

- Compliance testing.



Every legal requirement must have a verified evidence reference or an explicit unresolved status.



AGENT 7 — EVIDENCE VERIFICATION AGENT



Responsibilities:



- Verify every citation.

- Confirm source document existence.

- Confirm passage existence.

- Compare quotations against original source text.

- Confirm section identifiers.

- Detect altered quotations.

- Reject unsupported legal claims.

- Flag insufficient evidence.



This agent must perform actual programmatic verification.



An AI-generated assertion that a citation is valid is not sufficient.



AGENT 8 — REGULATORY CHANGE MONITOR



Responsibilities:



- Receive simulated amendments.

- Identify affected provisions.

- Identify dependent analyses.

- Identify affected conflicts.

- Re-evaluate evidence.

- Recalculate risk indicators.

- Regenerate affected architecture recommendations.

- Update policy versions.

- Preserve all previous versions.



Create a transparent agent activity panel displaying:



- Agent name.

- Execution status.

- Start time.

- Completion time.

- Input.

- Output.

- Evidence references.

- Errors.

- Verification status.



Statuses:



- Pending.

- Running.

- Completed.

- Failed.

- Skipped.



8. REGULATORY CORPUS MANAGEMENT



This is the foundation of LexForge.



Create a fully functional document-management system.



Supported formats:



- PDF.

- DOCX.

- TXT.

- CSV.



Allow users to:



- Upload documents.

- Add documents manually.

- Specify document title.

- Specify jurisdiction.

- Specify regulatory framework.

- Specify source.

- Specify document version.

- Specify effective date.

- Specify publication date when available.

- Add section identifiers.

- Preview extracted text.

- Search statutory provisions.

- View document processing status.

- Reprocess failed documents.

- Delete documents with confirmation.



Document pipeline:



UPLOAD → TEXT EXTRACTION → NORMALIZATION → SECTION DETECTION → CHUNKING → INDEXING → RETRIEVAL.



Preserve:



- Exact original text.

- Normalized search text.

- Section identifiers.

- Document identity.

- Page numbers when available.

- Version information.

- Source provenance.

- Upload timestamp.



Never overwrite the original statutory quotation with a generated summary.



Implement keyword search using PostgreSQL full-text search.



Add semantic retrieval when vector support is configured.



Provide a source viewer with the original text and relevant passage highlighted.



9. STRICT CITATION VERIFICATION ENGINE



Implement this as a separate backend service.



A statutory quotation can be marked VERIFIED only when:



1. Its source document exists.

2. Its passage exists.

3. Its section identifier is traceable.

4. Its quotation matches the stored original text exactly.

5. The associated claim is supported by the retrieved passage.



Use deterministic exact-text verification after retrieval.



Normalize whitespace only for comparison when appropriate, but retain and display the original quotation unchanged.



Create evidence identifiers such as internal UUIDs.



Evidence status:



- Verified.

- Partially Supported.

- Unsupported.

- Citation Mismatch.

- Insufficient Corpus.



If a claim lacks evidence, display:



"INSUFFICIENT STATUTORY EVIDENCE — CLAIM NOT VERIFIED."



If a model invents an article number or quotation, reject the claim.



Separate:



- Verified source text.

- AI-generated interpretation.

- Technical recommendation.

- Unverified claim.



Never use external web information or model knowledge to silently replace missing corpus evidence.



10. FORMAL CONFLICT MATRIX



Create a professional interactive conflict matrix.



Each conflict must include:



- Conflict ID.

- Conflict title.

- Jurisdiction A.

- Jurisdiction B.

- Framework A.

- Framework B.

- Provision A.

- Provision B.

- Exact quotation A.

- Exact quotation B.

- Obligation A.

- Obligation B.

- Conflict explanation.

- Applicability assumptions.

- Exceptions.

- Simultaneous compliance assessment.

- Conflict type.

- Severity.

- Evidence status.

- Proposed technical workaround.

- Remaining uncertainty.

- Human review requirement.



Conflict classifications:



- Direct Conflict.

- Conditional Conflict.

- Potential Regulatory Tension.

- Apparent Conflict.

- Compatible Obligations.

- No Established Conflict.

- Insufficient Evidence.



Severity:



- Critical.

- High.

- Medium.

- Low.

- No Established Conflict.



Provide filters for:



- Jurisdiction.

- Framework.

- Severity.

- Conflict type.

- Evidence status.



Clicking a conflict must open a detailed evidence panel.



Display the two statutory provisions side by side.



11. ARCHITECTURE STUDIO



Build an interactive technical architecture designer using React Flow or an equivalent supported library.



Generate architecture based on actual analysis results.



Possible components:



- Client Application.

- API Gateway.

- Data Collection Layer.

- Consent Management.

- Regional Processing Services.

- Jurisdiction-Specific Databases.

- Encryption Service.

- Identity and Access Management.

- Audit Logging.

- Data Retention Service.

- Deletion Workflow.

- Breach Notification Workflow.

- Cross-Border Access Gateway.

- Compliance Monitoring Engine.



Display:



- Data-flow direction.

- Processing locations.

- Storage locations.

- Security boundaries.

- Cross-border transfers.

- Control points.



Each component must provide:



- Component name.

- Purpose.

- Technical implementation.

- Related obligations.

- Supporting evidence IDs.

- Security considerations.

- Limitations.

- Remaining legal uncertainty.



Provide traceability from every proposed control to its exact statutory evidence.



Allow users to regenerate and compare architecture versions.



Never claim that a technical architecture automatically guarantees compliance.



12. COMPLIANCE POLICY GENERATOR



Create a dedicated policy-generation module.



Generate a professional structured compliance engineering specification.



Required sections:



1. Executive summary.

2. Product feature description.

3. Applicable jurisdictions.

4. Regulatory framework inventory.

5. Verified statutory obligations.

6. Mandatory user rights.

7. Data collection policy.

8. Data processing policy.

9. Data storage requirements.

10. Cross-border transfer controls.

11. Retention and deletion requirements.

12. Security and access-control requirements.

13. Breach notification requirements.

14. Audit and monitoring requirements.

15. Technical implementation controls.

16. Unresolved legal questions.

17. Compliance testing checklist.

18. Evidence and citation register.



Every legal requirement must reference a verified evidence identifier.



If evidence is missing, explicitly mark the requirement unresolved.



Never invent statutory deadlines or obligations.



Preserve mandatory rights.



Allow users to:



- View policy.

- Regenerate policy.

- Compare versions.

- Export PDF.

- Download a structured report.



13. REGULATORY AMENDMENT SIMULATOR



Create a fully functional amendment simulator.



Inputs:



- Existing legal document.

- Existing statutory section.

- Amendment description.

- Replacement statutory wording.

- Effective date.



Display this warning:



"SIMULATED REGULATORY AMENDMENT — NOT AN OFFICIAL LEGAL UPDATE."



On submission, execute this workflow:



1. Preserve the original document version.

2. Create a simulated amended version.

3. Preserve the original statutory wording.

4. Identify affected evidence records.

5. Identify previous analyses referencing the provision.

6. Identify affected obligations.

7. Re-run relevant retrieval and verification.

8. Re-evaluate existing conflicts.

9. Identify new, resolved, and modified conflicts.

10. Recalculate risk indicators.

11. Regenerate affected architecture controls.

12. Regenerate policy specifications.

13. Save a new analysis version.

14. Generate a before-and-after comparison.



Display:



- Original statutory text.

- Simulated amended text.

- Changed obligations.

- Newly identified conflicts.

- Resolved conflicts.

- Modified technical controls.

- Affected product features.

- Updated policy.

- Updated evidence status.



Never overwrite the original source.



Never represent a hypothetical amendment as authentic legislation.



14. MANDATORY RIGHTS PROTECTION ENGINE



Create a dedicated safeguard layer.



Display:



"MANDATORY RIGHTS PROTECTION: ACTIVE"



Never allow the generated architecture or policy to:



- Remove mandatory statutory rights.

- Weaken supported erasure rights.

- Omit mandatory access rights.

- Omit mandatory correction rights.

- Ignore supported notification deadlines.

- Replace statutory obligations with optional company policies.

- Circumvent mandatory legal requirements.

- Hide unresolved conflicts.



Create a Mandatory Rights Registry.



Store:



- Right ID.

- Jurisdiction.

- Exact statutory evidenc

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://lexforge-conflict-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/62c49afc-5557-4e68-99fa-d0a1eb022ea7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
