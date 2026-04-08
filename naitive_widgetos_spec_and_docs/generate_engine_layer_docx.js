const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, Header, Footer, PageNumber } = require('docx');

const output = '/home/user/workspace/naitive_widgetos_engine_guide.docx';
const border = { style: BorderStyle.SINGLE, size: 1, color: 'D4D1CA' };
const borders = { top: border, bottom: border, left: border, right: border };
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const P = (t) => new Paragraph({ children: [new TextRun({ text: t, font: 'Calibri', size: 22 })], spacing: { after: 100 } });
const B = (t) => new Paragraph({ children: [new TextRun({ text: `- ${t}`, font: 'Calibri', size: 22 })], indent: { left: 360 }, spacing: { after: 50 } });
const table = (rows, widths) => new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: widths, rows: rows.map((row, r) => new TableRow({ children: row.map((cell, c) => new TableCell({ width: { size: widths[c], type: WidthType.DXA }, borders, shading: { fill: r === 0 ? 'EDEDED' : 'FFFFFF', type: ShadingType.CLEAR }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: cell, font: 'Calibri', size: r === 0 ? 22 : 21, bold: r === 0 })] })] })) })) });

const scoringRows = [
  ['Section', 'Summary'],
  ['Inputs', 'Normalized input keys and value types used by formulas and rule conditions.'],
  ['Metrics', 'Named derived values calculated from formulas before scorecards resolve.'],
  ['Scorecards', 'Primary scoring structures using weighted_sum, band_lookup, or rule_accumulator methods.'],
  ['Derived outputs', 'Additional computed outputs passed into result and report generation.']
];

const rendererRows = [
  ['Component', 'Behavior'],
  ['text / textarea', 'Free-text entry with blur/change tracking and length validation.'],
  ['number', 'Numeric entry with min/max/step validation.'],
  ['select / radio', 'Single choice selection with event emission on selection.'],
  ['multi_select', 'Multiple discrete selections with selection-count validation.'],
  ['slider', 'Bounded numeric range with continuous value updates.'],
  ['boolean', 'Binary toggle with immediate value emission.']
];

const analyticsRows = [
  ['Group', 'Examples'],
  ['Builder events', 'builder_opened, prompt_submitted, concepts_generated, spec_generated, preview_generated, publish_succeeded'],
  ['Runtime events', 'widget_page_view, widget_started, step_viewed, lead_submitted, result_rendered, widget_completed'],
  ['Required payload', 'workspaceId, projectId, publishedAssetId, sessionId, eventType, timestamp'],
  ['Recommended payload', 'stepId, fieldKey, widgetType, complexityTier, gateMode, resultBand, ctaId']
];

const validationRows = [
  ['Validation Stage', 'Checks'],
  ['Pre-publish', 'Spec completeness, unique field keys, valid formula references, parseable rules, required capture fields, valid theme tokens, CTA presence.'],
  ['Preview', 'Non-empty result object, valid metrics, deterministic recommendation order, bounded section length, required result fields present.'],
  ['Quality flags', 'generic_copy, duplicate_recommendation, empty_section, invalid_formula_reference, missing_cta, weak_gate_copy, overcomplex_flow']
];

const doc = new Document({
  creator: 'Perplexity Computer',
  title: 'NAITIVE WidgetOS Engine Guide',
  styles: {
    default: { document: { run: { font: 'Calibri', size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: 34, bold: true, font: 'Calibri', color: '111111' }, paragraph: { spacing: { before: 220, after: 140 }, outlineLevel: 0 } }
    ]
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'NAITIVE WidgetOS Engine Guide', font: 'Calibri', size: 18, color: '555555' })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Page ', font: 'Calibri', size: 18, color: '555555' }), new TextRun({ children: [PageNumber.CURRENT], font: 'Calibri', size: 18, color: '555555' })] })] }) },
    children: [
      new Paragraph({ children: [new TextRun({ text: 'NAITIVE WidgetOS Engine Guide', font: 'Calibri', size: 38, bold: true })], spacing: { after: 100 } }),
      new Paragraph({ children: [new TextRun({ text: 'Build Layer 4: scoring DSL, renderer behavior, analytics taxonomy, output schemas, and validation', font: 'Calibri', size: 24, color: '555555' })], spacing: { after: 200 } }),
      P('This document defines the execution layer that turns widget specs into reliable, measurable interactive experiences.'),
      H1('Engine Principles'),
      B('The engine must stay deterministic where possible and explicit where AI assistance is used.'),
      B('Scoring and recommendation logic must be serializable and testable from config.'),
      B('Renderer behavior should be governed by component contracts, not ad hoc UI logic.'),
      B('Every meaningful action and engine transition must emit analytics events.'),
      B('Every result must pass structural and content validation before publish.'),
      H1('Scoring DSL'),
      P('The scoring DSL should evaluate normalized inputs into metrics, scorecards, and derived outputs. It should support formula operators such as arithmetic, clamp, conditional logic, and rounding.'),
      table(scoringRows, [2400, 6960]),
      H1('Recommendation Rules'),
      B('Recommendation rules should use a string condition in a constrained expression language and produce typed actions such as recommendation, warning, CTA, or report section.'),
      B('Rules should be resolved in priority order and may optionally stop further processing.'),
      H1('Renderer Behavior'),
      table(rendererRows, [2600, 6760]),
      H1('Analytics Taxonomy'),
      table(analyticsRows, [2400, 6960]),
      H1('Result and Report Outputs'),
      B('Result objects should include summaryCard, metrics, recommendations, sections, warnings, CTA, and reportData.'),
      B('Report payloads should include reportTitle, recipient, generatedAt, summary, sections, appendix, and CTA.'),
      H1('Validation Framework'),
      table(validationRows, [2200, 7160]),
      H1('Implementation Rules'),
      B('Build a pure engine evaluator that can run in unit tests without UI rendering.'),
      B('Keep formula evaluation sandboxed and restricted to documented operators.'),
      B('Centralize analytics emission through helpers to avoid payload drift.'),
      B('Validation must run both during preview and before publish.'),
      H1('Next Step'),
      P('After the engine layer, the next source-of-truth package should define the reporting layer and publishing layer in more depth: downloadable report templates, branded output rules, embed packaging behavior, and CRM handoff payloads.')
    ]
  }]
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(output, buffer);
  console.log(`Wrote ${output}`);
});
