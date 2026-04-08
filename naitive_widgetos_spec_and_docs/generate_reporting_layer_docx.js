const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, Header, Footer, PageNumber } = require('docx');

const output = '/home/user/workspace/naitive_widgetos_reporting_guide.docx';
const border = { style: BorderStyle.SINGLE, size: 1, color: 'D4D1CA' };
const borders = { top: border, bottom: border, left: border, right: border };
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const P = (t) => new Paragraph({ children: [new TextRun({ text: t, font: 'Calibri', size: 22 })], spacing: { after: 100 } });
const B = (t) => new Paragraph({ children: [new TextRun({ text: `- ${t}`, font: 'Calibri', size: 22 })], indent: { left: 360 }, spacing: { after: 50 } });
const table = (rows, widths) => new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: widths, rows: rows.map((row, r) => new TableRow({ children: row.map((cell, c) => new TableCell({ width: { size: widths[c], type: WidthType.DXA }, borders, shading: { fill: r === 0 ? 'EDEDED' : 'FFFFFF', type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: cell, font: 'Calibri', size: r === 0 ? 22 : 21, bold: r === 0 })] })] })) })) });

const reportRows = [
  ['Template Family', 'Purpose'],
  ['Assessment report', 'Executive-oriented diagnosis with score, strategic summary, recommendations, roadmap, and CTA.'],
  ['Calculator summary', 'Financial or operational estimate with metric grid, assumptions, savings logic, and next-step CTA.'],
  ['Benchmark brief', 'Peer-relative positioning with score band, interpretation, recommendations, and optional appendix.'],
  ['CRM snapshot', 'Compressed handoff for sales or nurture systems containing lead, project, result, and attribution context.']
];

const embedRows = [
  ['Mode', 'Behavior'],
  ['script_embed', 'Single script bootstraps hosted runtime in iframe or isolated shell.'],
  ['iframe_embed', 'Maximum compatibility for distribution on external websites and CMS environments.'],
  ['headless_runtime', 'Advanced mode where customers own shell UI but depend on WidgetOS APIs and runtime contracts.']
];

const publishRows = [
  ['Stage', 'Checks'],
  ['Publish readiness', 'Spec validation, engine validation, brand snapshot, analytics bindings, report template selection, CRM mapping, SEO metadata.'],
  ['Asset outputs', 'Hosted page, embed bundle, report binding, CRM mapping snapshot, asset version record.'],
  ['Quality gates', 'Missing brand snapshot, weak result summary, CTA mismatch, missing consent copy, untracked embed mode, export permission gaps.']
];

const crmRows = [
  ['Payload Block', 'Required Context'],
  ['Lead', 'Email plus optional first name, last name, company, role, and phone.'],
  ['Project', 'workspaceId, projectId, widgetType, publishedAssetId, reportTemplateId.'],
  ['Result', 'Summary title, summary value, score band, top recommendations, CTA identity, report URL.'],
  ['Attribution', 'Source, campaign, UTM medium, UTM source, and referrer for downstream reporting.']
];

const doc = new Document({
  creator: 'Perplexity Computer',
  title: 'NAITIVE WidgetOS Reporting and Publishing Guide',
  styles: {
    default: { document: { run: { font: 'Calibri', size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: 34, bold: true, font: 'Calibri', color: '111111' }, paragraph: { spacing: { before: 220, after: 140 }, outlineLevel: 0 } }
    ]
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'NAITIVE WidgetOS Reporting Guide', font: 'Calibri', size: 18, color: '555555' })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Page ', font: 'Calibri', size: 18, color: '555555' }), new TextRun({ children: [PageNumber.CURRENT], font: 'Calibri', size: 18, color: '555555' })] })] }) },
    children: [
      new Paragraph({ children: [new TextRun({ text: 'NAITIVE WidgetOS Reporting and Publishing Guide', font: 'Calibri', size: 36, bold: true })], spacing: { after: 100 } }),
      new Paragraph({ children: [new TextRun({ text: 'Build Layer 5: report templates, branded outputs, embeds, CRM payloads, and publish-time quality gates', font: 'Calibri', size: 24, color: '555555' })], spacing: { after: 200 } }),
      P('This document defines how WidgetOS results are packaged, exported, embedded, and handed off into downstream workflows.'),
      H1('Core Principles'),
      B('Every widget outcome should resolve into a shareable branded result object and a portable report payload.'),
      B('Publish flows must preserve brand fidelity across hosted pages, embeds, and exported artifacts.'),
      B('Lead handoff payloads must include enough context for downstream personalization and sales follow-up.'),
      B('Embed delivery should be secure, observable, and configurable without forking widget logic.'),
      B('Publishing must fail closed when branding, analytics, or compliance requirements are not satisfied.'),
      H1('Report Templates'),
      table(reportRows, [2600, 6760]),
      H1('Branding Output Rules'),
      B('Theme tokens must be snapshotted at publish time so reports and embeds remain visually stable after release.'),
      B('Hosted page, embed shell, email summary, and exported report should share the same headline, CTA, and result taxonomy vocabulary.'),
      B('Dark mode should remain the default visual language, with optional light-mode export generated from the same normalized token set.'),
      H1('Embed Packaging'),
      table(embedRows, [2400, 6960]),
      H1('CRM Handoff Payloads'),
      table(crmRows, [2200, 7160]),
      H1('Publishing Workflow'),
      table(publishRows, [2400, 6960]),
      H1('Export Rules'),
      B('Supported downloads should include PDF, PNG summary card, CSV results, and JSON result payload.'),
      B('Exports should use the publish-time asset snapshot rather than mutable draft configuration.'),
      B('PII fields should be excluded from CSV and JSON exports unless workspace settings explicitly permit them.'),
      H1('Implementation Rules'),
      B('Treat report generation as a first-class product path, not a post-processing afterthought.'),
      B('Store publish-time snapshots for theme tokens, CTA copy, and CRM mappings.'),
      B('Do not let embed packaging bypass analytics or consent requirements.'),
      B('Every published asset should declare which report template and CRM mapping version it uses.'),
      H1('Next Step'),
      P('The remaining handoff work is a master package that links the PRD, architecture, builder, engine, and reporting layers into one implementation guide and manifest for the build team.')
    ]
  }]
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(output, buffer);
  console.log(`Wrote ${output}`);
});
