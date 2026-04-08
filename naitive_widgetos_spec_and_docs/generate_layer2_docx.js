const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, Header, Footer, PageNumber } = require('docx');

const output = '/home/user/workspace/naitive_widgetos_architecture_guide.docx';
const border = { style: BorderStyle.SINGLE, size: 1, color: 'D4D1CA' };
const borders = { top: border, bottom: border, left: border, right: border };
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const P = (t) => new Paragraph({ children: [new TextRun({ text: t, font: 'Calibri', size: 22 })], spacing: { after: 100 } });
const B = (t) => new Paragraph({ children: [new TextRun({ text: `- ${t}`, font: 'Calibri', size: 22 })], indent: { left: 360 }, spacing: { after: 50 } });
const rowTable = (rows, widths) => new Table({
  width: { size: 9360, type: WidthType.DXA },
  columnWidths: widths,
  rows: rows.map((row, r) => new TableRow({ children: row.map((cell, c) => new TableCell({ width: { size: widths[c], type: WidthType.DXA }, borders, shading: { fill: r === 0 ? 'EDEDED' : 'FFFFFF', type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: cell, font: 'Calibri', size: r === 0 ? 22 : 21, bold: r === 0 })] })] })) }))
});

const repoRows = [
  ['Path', 'Purpose'],
  ['apps/web', 'Main app with builder, workspace shell, hosted widget pages, library, analytics, and project views.'],
  ['packages/ui', 'Shared UI components, theme tokens, cards, forms, and app shell primitives.'],
  ['packages/widget-runtime', 'Embeddable widget runtime for hosted and embedded experiences.'],
  ['packages/widget-schema', 'Shared types and schemas for concepts, specs, published configs, and results.'],
  ['packages/ai', 'Prompt orchestration, concept generation, evaluations, and structured output helpers.'],
  ['packages/branding', 'Brand extraction and theme normalization helpers.'],
  ['packages/database', 'Prisma schema, migrations, and database client access.'],
  ['packages/analytics', 'Event helpers and reporting queries.'],
  ['packages/integrations', 'Email delivery, webhooks, and CRM payload builders.']
];

const apiRows = [
  ['Endpoint', 'Purpose'],
  ['POST /api/builder/interpret', 'Normalize the natural-language request into structured context.'],
  ['POST /api/builder/concepts', 'Create multiple candidate widget concepts.'],
  ['POST /api/specs', 'Create or revise a structured widget spec version.'],
  ['POST /api/generate/preview', 'Generate preview config and validation result.'],
  ['POST /api/publish', 'Publish hosted pages and embeds.'],
  ['POST /api/brand/import', 'Create brand profile from company URL.'],
  ['POST /api/leads/capture', 'Persist lead plus response payload.'],
  ['POST /api/events', 'Track product and widget interaction events.'],
  ['GET /api/analytics/projects/:projectId', 'Return project funnel metrics.'],
  ['POST /api/research/opportunities', 'Generate opportunity briefs for widget ideas.']
];

const m1Rows = [
  ['Order', 'Milestone 1 Task'],
  ['1', 'Initialize monorepo and package structure.'],
  ['2', 'Install core dependencies and shared config.'],
  ['3', 'Set up environment variable validation and deployment config.'],
  ['4', 'Implement auth scaffold and protected app shell.'],
  ['5', 'Create Prisma schema and initial migration.'],
  ['6', 'Seed demo workspace and starter records.'],
  ['7', 'Build dark-mode token system and core shell UI.'],
  ['8', 'Create workspace dashboard and project creation flow.'],
  ['9', 'Implement event ingestion endpoint and helpers.'],
  ['10', 'Add smoke tests and milestone documentation.']
];

const doc = new Document({
  creator: 'Perplexity Computer',
  title: 'NAITIVE WidgetOS Architecture Guide',
  styles: {
    default: { document: { run: { font: 'Calibri', size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: 34, bold: true, font: 'Calibri', color: '111111' }, paragraph: { spacing: { before: 220, after: 140 }, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: 28, bold: true, font: 'Calibri', color: '111111' }, paragraph: { spacing: { before: 150, after: 100 }, outlineLevel: 1 } }
    ]
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'NAITIVE WidgetOS Architecture Guide', font: 'Calibri', size: 18, color: '555555' })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Page ', font: 'Calibri', size: 18, color: '555555' }), new TextRun({ children: [PageNumber.CURRENT], font: 'Calibri', size: 18, color: '555555' })] })] }) },
    children: [
      new Paragraph({ children: [new TextRun({ text: 'NAITIVE WidgetOS Architecture Guide', font: 'Calibri', size: 38, bold: true })], spacing: { after: 100 } }),
      new Paragraph({ children: [new TextRun({ text: 'Build Layer 2: repository structure, schema, APIs, and Milestone 1 execution', font: 'Calibri', size: 24, color: '555555' })], spacing: { after: 200 } }),
      P('This document translates the PRD into implementation-ready architecture, schema, route contracts, and an ordered foundation build plan for autonomous execution.'),
      H1('Repository Structure'),
      P('The repo should be organized so product UI, widget runtime, schemas, AI orchestration, branding logic, and data access evolve independently but share typed contracts.'),
      rowTable(repoRows, [2800, 6560]),
      H1('Module Boundaries'),
      B('Workspace module owns workspace settings, memberships, project access, and brand defaults.'),
      B('Builder module owns prompt intake, concept generation, and spec versioning.'),
      B('Widget-generation module owns preview config, logic compilation, and published output generation.'),
      B('Branding module owns URL ingestion, asset discovery, and token normalization.'),
      B('Lead-capture module owns gate configuration, lead persistence, and follow-up routing.'),
      B('Analytics module owns event schema and funnel reporting.'),
      B('Research module owns opportunity brief generation and search-intent classification.'),
      H1('Database Design'),
      P('Use Prisma over Postgres for the MVP. Persist JSON payloads for generated specs, assumptions, outputs, and event payloads, but keep relationships explicit for querying and analytics.'),
      B('Core entities: User, Workspace, WorkspaceMember, BrandProfile, AudienceProfile, OfferProfile, WidgetProject, WidgetConcept, WidgetSpecVersion, PublishedAsset, Lead, LeadResponse, Event, OpportunityBrief, Experiment.'),
      B('Each WidgetProject should point to a current spec version but preserve full version history.'),
      B('Published assets must support both hosted and embed modes.'),
      B('Events should be captured from day one so optimization systems have historical data later.'),
      H1('API Surface'),
      rowTable(apiRows, [3600, 5760]),
      H1('Milestone 1 Plan'),
      P('Milestone 1 should deliver a stable product shell, working schema, seeded demo data, protected workspace routes, and baseline event ingestion before any advanced AI builder work starts.'),
      rowTable(m1Rows, [1200, 8160]),
      H1('Autonomous Build Rules'),
      B('Build the thinnest end-to-end vertical slice that satisfies the milestone output, then harden it.'),
      B('Do not start generation, branding, or research flows until workspace, schema, and event foundations exist.'),
      B('Every request and response should be typed with shared schema contracts.'),
      B('Default visual direction remains dark, minimal, premium, and conversion-oriented.'),
      B('After each completed step, update documentation with files touched, current status, and known risks.'),
      H1('Next Step'),
      P('After Milestone 1 is complete, the next implementation focus should be the natural-language builder: prompt interpretation, concept generation, editable spec generation, and complexity scoring.')
    ]
  }]
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(output, buffer);
  console.log(`Wrote ${output}`);
});
