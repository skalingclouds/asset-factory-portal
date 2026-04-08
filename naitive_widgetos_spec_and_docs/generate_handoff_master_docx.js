const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, Header, Footer, PageNumber } = require('docx');

const output = '/home/user/workspace/naitive_widgetos_handoff_guide.docx';
const border = { style: BorderStyle.SINGLE, size: 1, color: 'D4D1CA' };
const borders = { top: border, bottom: border, left: border, right: border };
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const P = (t) => new Paragraph({ children: [new TextRun({ text: t, font: 'Calibri', size: 22 })], spacing: { after: 100 } });
const B = (t) => new Paragraph({ children: [new TextRun({ text: `- ${t}`, font: 'Calibri', size: 22 })], indent: { left: 360 }, spacing: { after: 50 } });
const table = (rows, widths) => new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: widths, rows: rows.map((row, r) => new TableRow({ children: row.map((cell, c) => new TableCell({ width: { size: widths[c], type: WidthType.DXA }, borders, shading: { fill: r === 0 ? 'EDEDED' : 'FFFFFF', type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: cell, font: 'Calibri', size: r === 0 ? 22 : 21, bold: r === 0 })] })] })) })) });

const layerRows = [
  ['Layer', 'Purpose'],
  ['PRD', 'Product vision, personas, widget categories, core systems, and milestone roadmap.'],
  ['Architecture', 'Repo structure, routes, modules, data model, APIs, and implementation boundaries.'],
  ['Builder', 'WidgetSpec schema, prompt interpretation, runtime config, preview contract, and seeded archetypes.'],
  ['Engine', 'Scoring DSL, recommendation rules, renderer contracts, analytics taxonomy, result schemas, and validation.'],
  ['Reporting', 'Report templates, branding outputs, embed packaging, CRM handoff payloads, export rules, and publish gates.']
];

const priorityRows = [
  ['Priority', 'Definition'],
  ['Platform foundation', 'Workspace, auth, project persistence, version history, and shared packages.'],
  ['Builder foundation', 'WidgetSpec schema, prompt interpretation contracts, runtime config compiler, and template seeding.'],
  ['Engine foundation', 'Pure evaluator, scoring DSL, analytics, validation, and result composition.'],
  ['Publishing foundation', 'Hosted pages, embeds, report templates, export pipeline, and CRM mappings.'],
  ['QA foundation', 'Regression fixtures, preview tests, publish checks, and artifact version snapshots.']
];

const handoffRows = [
  ['Artifact Type', 'How to use it'],
  ['DOCX guides', 'Human-readable build context and implementation reference for each layer.'],
  ['JSON packs', 'Primary implementation contracts for schemas, rules, states, and payloads.'],
  ['XLSX references', 'Structured quick-reference views for archetypes, checklists, and delivery modes.'],
  ['Markdown instructions', 'Build-operating notes and implementation rules for direct execution.'],
  ['Generator scripts', 'Rebuild or revise any artifact set programmatically.']
];

const doc = new Document({
  creator: 'Perplexity Computer',
  title: 'NAITIVE WidgetOS Final Handoff Guide',
  styles: {
    default: { document: { run: { font: 'Calibri', size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: 34, bold: true, font: 'Calibri', color: '111111' }, paragraph: { spacing: { before: 220, after: 140 }, outlineLevel: 0 } }
    ]
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'NAITIVE WidgetOS Final Handoff Guide', font: 'Calibri', size: 18, color: '555555' })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Page ', font: 'Calibri', size: 18, color: '555555' }), new TextRun({ children: [PageNumber.CURRENT], font: 'Calibri', size: 18, color: '555555' })] })] }) },
    children: [
      new Paragraph({ children: [new TextRun({ text: 'NAITIVE WidgetOS Final Handoff Guide', font: 'Calibri', size: 36, bold: true })], spacing: { after: 100 } }),
      new Paragraph({ children: [new TextRun({ text: 'Master implementation package linking the PRD, architecture, builder, engine, and reporting layers', font: 'Calibri', size: 24, color: '555555' })], spacing: { after: 200 } }),
      P('This document is the final handoff reference for moving NAITIVE WidgetOS from strategy artifacts into repository setup and product code.'),
      H1('Included Layers'),
      table(layerRows, [2000, 7360]),
      H1('Implementation Order'),
      B('Set up the monorepo, shared packages, auth, workspace model, and persistence foundation first.'),
      B('Implement builder schemas, prompt contracts, archetypes, and runtime compiler next.'),
      B('Implement the engine evaluator, validation framework, analytics bindings, and result composition after the builder contract is stable.'),
      B('Implement reporting, export, embed delivery, and CRM mapping after engine outputs are stable.'),
      B('Use seeded archetypes and publish checks as regression fixtures before expanding the template library.'),
      H1('First-Code Priorities'),
      table(priorityRows, [2200, 7160]),
      H1('Quality Requirements'),
      B('No publish without validation across spec, engine, branding, analytics, reporting, and export checks.'),
      B('Use publish-time snapshots for theme tokens, CTA copy, report template binding, and CRM mapping versions.'),
      B('Treat archetypes as both seed templates and regression fixtures.'),
      B('Keep runtime behavior deterministic from structured config instead of prompt text.'),
      H1('How to Use the Bundle'),
      table(handoffRows, [2200, 7160]),
      H1('Execution Instruction'),
      P('Use the JSON packs as the primary implementation contracts. Use the DOCX guides for human-readable context, the XLSX files for structured quick reference, and the markdown instructions for direct build-operating notes. The generator scripts let the team revise any layer without rewriting documents manually.')
    ]
  }]
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(output, buffer);
  console.log(`Wrote ${output}`);
});
