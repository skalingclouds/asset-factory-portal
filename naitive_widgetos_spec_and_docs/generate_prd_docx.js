const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, ExternalHyperlink, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, Header, Footer, PageNumber, PageBreak, TableOfContents, LevelFormat } = require('docx');

const output = '/home/user/workspace/naitive_widget_platform_prd.docx';

const border = { style: BorderStyle.SINGLE, size: 1, color: 'D4D1CA' };
const borders = { top: border, bottom: border, left: border, right: border };

const sectionTitle = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] });
const subTitle = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const body = (text) => new Paragraph({ children: [new TextRun({ text, font: 'Calibri', size: 22 })], spacing: { after: 120 } });
const bullet = (text) => new Paragraph({ children: [new TextRun({ text: `- ${text}`, font: 'Calibri', size: 22 })], indent: { left: 360 }, spacing: { after: 60 } });
const numbered = (n, text) => new Paragraph({ children: [new TextRun({ text: `${n}. ${text}`, font: 'Calibri', size: 22 })], indent: { left: 360 }, spacing: { after: 60 } });
const mixedLinksParagraph = () => new Paragraph({ children: [ new TextRun({ text: 'Reference pattern inspiration includes ', font: 'Calibri', size: 22 }), new ExternalHyperlink({ link: 'https://wrapifai.com', children: [new TextRun({ text: 'WrapifAI', style: 'Hyperlink', font: 'Calibri', size: 22 })] }), new TextRun({ text: ' and ', font: 'Calibri', size: 22 }), new ExternalHyperlink({ link: 'https://tryfreetool.com/', children: [new TextRun({ text: 'TryFreeTool', style: 'Hyperlink', font: 'Calibri', size: 22 })] }), new TextRun({ text: '.', font: 'Calibri', size: 22 }) ], spacing: { after: 120 } });
const contentsLine = (text) => new Paragraph({ children: [new TextRun({ text, font: 'Calibri', size: 22, color: '555555' })], spacing: { after: 40 } });

const table = (rows, widths=[2400, 6960]) => new Table({
  width: { size: 9360, type: WidthType.DXA },
  columnWidths: widths,
  rows: rows.map((row, idx) => new TableRow({
    children: row.map((cell, cidx) => new TableCell({
      width: { size: widths[cidx] || widths[0], type: WidthType.DXA },
      borders,
      shading: { fill: idx === 0 ? 'EDEDED' : 'FFFFFF', type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text: cell, font: 'Calibri', size: idx === 0 ? 22 : 21, bold: idx === 0 })] })]
    }))
  }))
});

const milestonesTable = table([
  ['Milestone', 'Goal'],
  ['M1 Foundation', 'Stand up the workspace shell, data model, design system, and event pipeline.'],
  ['M2 Prompt-to-Spec Builder', 'Convert natural-language inputs into multiple concepts and editable specs.'],
  ['M3 Generator Engine', 'Generate hosted and embeddable widgets for the initial archetypes.'],
  ['M4 Branding Integration', 'Import a brand from URL and normalize it into safe theme tokens.'],
  ['M5 Lead Capture and Follow-Up', 'Persist leads with context and deliver outputs and routing payloads.'],
  ['M6 SEO Research Agent', 'Recommend high-intent widget opportunities and launch builds from briefs.'],
  ['M7 Template Library and Remixing', 'Make winning widgets reusable, searchable, and easy to adapt.'],
  ['M8 Optimization Layer', 'Measure performance and recommend conversion improvements.'],
  ['M9 Agency Expansion', 'Support multi-client, white-label, and client-reporting workflows.']
], [2800, 6560]);

const widgetTable = table([
  ['Category', 'Example Widgets'],
  ['Diagnostic', 'AI Readiness Scorecard; AI Ops Maturity Audit; RAG Readiness Checker'],
  ['Calculator', 'AI ROI Calculator; Support Automation Savings Estimator; Agent Deployment Cost Calculator'],
  ['Recommendation', 'Best AI Stack Recommender; LLM Model Selection Advisor; AI Use-Case Matcher'],
  ['Planning', '90-Day AI Adoption Planner; AI Agent Rollout Roadmap Builder; AI Experiment Backlog Generator'],
  ['Simulation', 'AI Sales Objection Simulator; Support Escalation Simulator; Prompt Quality Battle Tester'],
  ['Benchmark', 'AI Maturity Benchmark; Automation Gap Benchmark; AI Risk Posture Benchmark']
], [2200, 7160]);

const systemTable = table([
  ['System', 'Purpose'],
  ['SEO Widget Researcher Agent', 'Discover search-intent opportunities and recommend which interactive tools to create.'],
  ['Natural Language Widget Builder', 'Transform plain-English prompts into editable widget specs.'],
  ['Widget Generator Engine', 'Compile specs into working hosted pages and embeddable experiences.'],
  ['Branding Harvester', 'Ingest a company URL and infer usable brand tokens and styling.'],
  ['Complexity Engine', 'Score generated work XS–XXL for pricing, routing, and review.'],
  ['Surprise Me AI', 'Generate differentiated widget ideas from sparse business context.']
], [3000, 6360]);

const doc = new Document({
  creator: 'Perplexity Computer',
  title: 'NAITIVE WidgetOS PRD',
  description: 'Source-of-truth PRD for the NAITIVE WidgetOS platform',
  styles: {
    default: {
      document: { run: { font: 'Calibri', size: 22, color: '000000' } }
    },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 34, bold: true, font: 'Calibri', color: '111111' },
        paragraph: { spacing: { before: 240, after: 160 }, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 28, bold: true, font: 'Calibri', color: '111111' },
        paragraph: { spacing: { before: 180, after: 120 }, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 24, bold: true, font: 'Calibri', color: '111111' },
        paragraph: { spacing: { before: 120, after: 80 }, outlineLevel: 2 } }
    ]
  },
  sections: [{
    properties: {
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } }
    },
    headers: {
      default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'NAITIVE WidgetOS PRD', font: 'Calibri', size: 18, color: '555555' })] })] })
    },
    footers: {
      default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Page ', font: 'Calibri', size: 18, color: '555555' }), new TextRun({ children: [PageNumber.CURRENT], font: 'Calibri', size: 18, color: '555555' })] })] })
    },
    children: [
      new Paragraph({ alignment: AlignmentType.LEFT, children: [new TextRun({ text: 'NAITIVE WidgetOS', font: 'Calibri', size: 40, bold: true, color: '111111' })], spacing: { after: 120 } }),
      new Paragraph({ children: [new TextRun({ text: 'Source-of-Truth Product Requirements Document', font: 'Calibri', size: 28, color: '555555' })], spacing: { after: 120 } }),
      new Paragraph({ children: [new TextRun({ text: 'Version 1.0 | March 9, 2026 | Owner: Chris Skaling / NAITIVE', font: 'Calibri', size: 22, color: '555555' })], spacing: { after: 240 } }),
      body('This document defines the product vision, system architecture, user experience, scope, and execution roadmap for an AI-native platform that generates branded interactive lead-generation widgets, tools, calculators, analyzers, and simulations focused on AI adoption, automation, and AI-enabled business workflows.'),
      mixedLinksParagraph(),
      new Paragraph({ children: [new TextRun({ text: 'Document Map', font: 'Calibri', size: 28, bold: true })], spacing: { before: 120, after: 120 } }),
      contentsLine('Product Vision'),
      contentsLine('Problem Statement'),
      contentsLine('Reference Pattern Deconstruction'),
      contentsLine('Target Users'),
      contentsLine('Product Thesis'),
      contentsLine('Widget Ecosystem'),
      contentsLine('Core Systems'),
      contentsLine('User Experience'),
      contentsLine('Design Standards'),
      contentsLine('Technical Architecture'),
      contentsLine('Functional Requirements'),
      contentsLine('Success Metrics'),
      contentsLine('Milestone Plan'),
      contentsLine('Recommended MVP Shape'),
      contentsLine('Autonomous Execution Framework'),
      contentsLine('Recommended Initial Widget Set'),
      contentsLine('Strategic Take'),
      new Paragraph({ children: [new PageBreak()] }),

      sectionTitle('Product Vision'),
      body('Build the best platform for producing AI-native interactive demand-generation assets that combine utility, branding, personalization, SEO leverage, and conversion optimization into one operating system.'),
      body('The platform should not behave like a generic form builder or static lead magnet generator. It should behave like a demand-generation factory that discovers opportunities, creates differentiated tools, publishes them quickly, and improves them over time.'),

      sectionTitle('Problem Statement'),
      body('Teams selling AI services, AI software, and automation solutions need more effective acquisition assets than ebooks, landing pages, or simple forms. Existing widget builders are too generic, too manual, or not focused on AI-native use cases. Existing AI tools may generate copy, but they do not reliably produce deployable, branded, conversion-capable interactive experiences.'),
      body('NAITIVE WidgetOS solves this by enabling natural-language widget creation, automated branding, deployable hosted and embeddable experiences, AI-assisted research, and measurable optimization loops.'),

      sectionTitle('Reference Pattern Deconstruction'),
      subTitle('WrapifAI Pattern'),
      body('WrapifAI demonstrates the strength of a prompt-to-tool builder focused on mini-tools, fast generation, customization, embedding, and backend hooks. The key lesson is that the user should move quickly from “describe the tool” to “publish the tool.”'),
      bullet('Lead with a prompt asking what the user wants to build.'),
      bullet('Keep the workflow short: describe, generate, customize, publish.'),
      bullet('Treat embed and share as first-class distribution paths.'),
      bullet('Support notifications and webhooks so generated tools can act as true lead capture assets.'),
      subTitle('TryFreeTool Pattern'),
      body('TryFreeTool demonstrates the compounding value of a searchable library of narrow, fast, AI-powered utilities designed for organic discovery. The key lesson is that a broad library of focused tools can create strong long-tail SEO and repeated usage.'),
      bullet('A gallery of specific tools compounds organic discovery.'),
      bullet('Each tool should deliver immediate utility with low friction.'),
      bullet('Template reuse and category expansion matter more than bespoke one-off creation.'),
      bullet('Category pages and use-case pages can act as scalable acquisition surfaces.'),
      subTitle('Shared Product Pattern'),
      bullet('Immediate interactive utility before lead capture.'),
      bullet('Progressive personalization as the user provides context.'),
      bullet('Lead conversion timed at the moment of perceived value.'),
      bullet('Embed-first and directory-friendly distribution.'),
      bullet('Reusable templates that expand coverage quickly.'),

      sectionTitle('Target Users'),
      subTitle('Primary Personas'),
      bullet('Agency Builder: launches many branded widgets across client accounts and needs white-label scale.'),
      bullet('Growth Marketer: needs SEO opportunities, conversion improvements, campaign-specific tools, and analytics.'),
      bullet('Founder / Operator: needs differentiated acquisition assets that look premium and can be launched quickly.'),

      sectionTitle('Product Thesis'),
      bullet('Interactive utility converts better than static lead magnets because users receive value before being asked to convert.'),
      bullet('AI-native builder workflows should start from plain-English intent and generate concepts, logic, branding, and deployment artifacts automatically.'),
      bullet('The product should behave like a demand-generation factory rather than a set of isolated widgets.'),

      sectionTitle('Widget Ecosystem'),
      body('The platform should support multiple widget families so customers can deploy different kinds of value experiences depending on acquisition channel and audience maturity.'),
      widgetTable,

      sectionTitle('Core Systems'),
      systemTable,

      sectionTitle('User Experience'),
      subTitle('Builder Flow'),
      numbered(1, 'User enters a plain-English request describing the tool they want to build.'),
      numbered(2, 'The system interprets the request and produces multiple concept options.'),
      numbered(3, 'The user selects one concept and reviews an editable structured spec.'),
      numbered(4, 'The user adjusts copy, logic, branding, gate behavior, and outputs as needed.'),
      numbered(5, 'The platform generates preview artifacts and deployable outputs.'),
      numbered(6, 'The user publishes to a hosted page or embed and begins collecting analytics and leads.'),
      subTitle('Visitor Flow'),
      numbered(7, 'Visitor lands on the widget page or embedded experience.'),
      numbered(8, 'Visitor receives immediate partial value through questions, calculations, or interaction.'),
      numbered(9, 'The platform places a value-aligned lead gate before the richest result, report, or roadmap.'),
      numbered(10, 'Visitor receives the final result and enters a follow-up motion such as email delivery or sales CTA.'),
      subTitle('Optimization Flow'),
      numbered(11, 'The platform measures starts, completions, gate conversion, and CTA clicks.'),
      numbered(12, 'The system identifies weak points and recommends tests.'),
      numbered(13, 'The user launches variants and tracks outcomes.'),

      sectionTitle('Design Standards'),
      body('The product should be dark-mode first with black-and-white minimalism, shadcn-inspired component structure, strong hierarchy, high contrast, restrained motion, and premium SaaS polish. Result screens should feel like lightweight intelligence dashboards rather than quiz pages.'),
      bullet('Use one accent color by default, with brand override when a brand kit exists.'),
      bullet('Favor command-bar and natural-language input patterns over dense configuration panels.'),
      bullet('Preserve accessibility in contrast, spacing, error states, and form clarity.'),

      sectionTitle('Technical Architecture'),
      subTitle('Frontend'),
      bullet('Next.js with TypeScript as the application shell.'),
      bullet('Tailwind and shadcn/ui for UI primitives and composable builder surfaces.'),
      bullet('Embeddable widget runtime as a separate package.'),
      subTitle('Backend'),
      bullet('Node / TypeScript services.'),
      bullet('Postgres for core entities and versions.'),
      bullet('Redis or queueing layer for generation and async jobs.'),
      bullet('Object storage for assets and generated reports.'),
      bullet('Event pipeline for analytics and experimentation.'),
      subTitle('Core Entities'),
      bullet('Workspace, BrandProfile, AudienceProfile, OfferProfile, WidgetProject, WidgetSpec, WidgetVersion, PublishedAsset, Lead, OpportunityBrief, Experiment, Recommendation, ReportArtifact.'),

      sectionTitle('Functional Requirements'),
      subTitle('P0 Must-Haves'),
      bullet('Natural-language widget creation.'),
      bullet('Multiple concept variants from a single prompt.'),
      bullet('Editable structured spec before publish.'),
      bullet('Hosted page and embeddable output generation.'),
      bullet('Lead capture gate configuration.'),
      bullet('Brand import from company URL.'),
      bullet('Result or report delivery.'),
      bullet('Analytics for starts, completions, and conversions.'),
      bullet('Template save and clone.'),
      bullet('Complexity scoring XS–XXL.'),
      subTitle('P1 Nice-to-Haves'),
      bullet('A/B experiment suggestions and basic varianting.'),
      bullet('CRM-ready payloads and integrations.'),
      bullet('Industry benchmark support.'),
      bullet('Multi-page widget flows.'),
      bullet('Agency white-label controls.'),
      subTitle('P2 Future Considerations'),
      bullet('Autonomous optimization loops.'),
      bullet('Live-data XXL widgets.'),
      bullet('Community template marketplace.'),
      bullet('Multilingual generation.'),

      sectionTitle('Success Metrics'),
      bullet('Time to first published widget.'),
      bullet('Widget completion rate.'),
      bullet('Lead capture conversion rate.'),
      bullet('Deploy-to-first-lead time.'),
      bullet('Template reuse rate.'),
      bullet('Adoption of AI-generated builder flow.'),
      bullet('Retention by workspace at 30 and 90 days.'),

      sectionTitle('Milestone Plan'),
      milestonesTable,

      sectionTitle('Recommended MVP Shape'),
      body('The sharpest first version should launch with the prompt-to-widget builder, five to eight core archetypes, hosted and embedded deployment, brand import, lead gate configuration, result delivery, analytics, complexity scoring, and a simple template library.'),
      body('Hold deeper benchmarking, heavy CRM integration, advanced experimentation, full white-label control, and autonomous optimization for later phases.'),

      sectionTitle('Autonomous Execution Framework'),
      bullet('Progress milestone by milestone with explicit artifacts, acceptance criteria, and completion markers.'),
      bullet('No milestone is complete until a working UI or service behavior exists.'),
      bullet('Each milestone should produce implementation notes, schema updates, API contracts, test checklists, and known issues.'),
      bullet('Blockers should pause only dependent branches, not all progress.'),
      bullet('Versioned documentation should remain the source of truth as implementation evolves.'),

      sectionTitle('Recommended Initial Widget Set'),
      bullet('AI Readiness Scorecard'),
      bullet('AI ROI Calculator'),
      bullet('Support Automation Savings Estimator'),
      bullet('AI Use-Case Prioritizer'),
      bullet('AI Agent Fit Analyzer'),
      bullet('RAG Readiness Checker'),
      bullet('AI Sales Objection Simulator'),
      bullet('90-Day AI Adoption Planner'),

      sectionTitle('Strategic Take'),
      body('The defensible version of this product is not a generic widget builder. It is an AI demand-generation operating system whose edge comes from concept generation intelligence, output quality, conversion architecture, branding automation, reusable templates, and feedback loops from performance data.'),
      body('This document, together with the implementation backlog workbook and machine-readable build brief, should be treated as the initial source of truth for autonomous build execution.'),
    ]
  }]
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(output, buffer);
  console.log(`Wrote ${output}`);
});
