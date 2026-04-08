import json
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.worksheet.page import PageMargins

root = Path('/home/user/workspace')
json_path = root / 'naitive_widgetos_reporting_pack.json'
xlsx_path = root / 'naitive_widgetos_reporting_reference.xlsx'
md_path = root / 'naitive_widgetos_reporting_instructions.md'

reporting = {
    'overview': {
        'name': 'NAITIVE WidgetOS Reporting and Publishing Layer',
        'goal': 'Define branded result outputs, downloadable reports, embed packaging, CRM handoff payloads, and publish-time quality gates that complete the WidgetOS delivery chain.',
        'principles': [
            'Every widget outcome should resolve into a shareable, branded result object and a portable report payload.',
            'Publish flows must preserve brand fidelity across hosted pages, embeds, and exported artifacts.',
            'Lead handoff payloads must include enough context for downstream personalization and sales follow-up.',
            'Embed delivery should be secure, observable, and configurable without forking widget logic.',
            'Publishing must fail closed when branding, analytics, or compliance requirements are not satisfied.'
        ]
    },
    'report_templates': {
        'formats': ['inline_result_view', 'pdf_report', 'email_summary', 'crm_snapshot'],
        'template_schema': {
            'type': 'object',
            'required': ['templateId', 'reportType', 'audience', 'sections'],
            'properties': {
                'templateId': {'type': 'string'},
                'reportType': {'type': 'string', 'enum': ['summary', 'assessment', 'calculator', 'benchmark', 'roadmap']},
                'audience': {'type': 'string'},
                'deliveryModes': {'type': 'array', 'items': {'type': 'string'}},
                'sections': {
                    'type': 'array',
                    'items': {
                        'type': 'object',
                        'required': ['id', 'type', 'title'],
                        'properties': {
                            'id': {'type': 'string'},
                            'type': {'type': 'string', 'enum': ['hero', 'summary', 'metric_grid', 'chart', 'recommendations', 'roadmap', 'appendix', 'cta_block']},
                            'title': {'type': 'string'},
                            'required': {'type': 'boolean'},
                            'dataBinding': {'type': 'string'},
                            'maxItems': {'type': 'number'}
                        }
                    }
                },
                'ctaPolicy': {'type': 'object'},
                'brandingMode': {'type': 'string', 'enum': ['workspace_default', 'project_override', 'published_asset_snapshot']}
            }
        },
        'starter_templates': [
            {
                'templateId': 'assessment-pdf-v1',
                'reportType': 'assessment',
                'audience': 'Executive buyer',
                'deliveryModes': ['pdf_report', 'email_summary', 'crm_snapshot'],
                'sections': ['hero', 'summary', 'metric_grid', 'recommendations', 'roadmap', 'cta_block']
            },
            {
                'templateId': 'calculator-summary-v1',
                'reportType': 'calculator',
                'audience': 'Operator / evaluator',
                'deliveryModes': ['inline_result_view', 'pdf_report', 'crm_snapshot'],
                'sections': ['hero', 'summary', 'metric_grid', 'chart', 'recommendations', 'cta_block']
            },
            {
                'templateId': 'benchmark-brief-v1',
                'reportType': 'benchmark',
                'audience': 'Growth or RevOps leader',
                'deliveryModes': ['inline_result_view', 'email_summary', 'crm_snapshot'],
                'sections': ['hero', 'summary', 'metric_grid', 'recommendations', 'appendix', 'cta_block']
            }
        ]
    },
    'branding_output_rules': {
        'theme_tokens_required': ['surface', 'surfaceElevated', 'textPrimary', 'textMuted', 'accent', 'accentForeground', 'border', 'success', 'warning'],
        'asset_rules': [
            'Logo lockup should support square, horizontal, and text-only fallback modes.',
            'Published reports should snapshot theme tokens at publish time to prevent retroactive visual drift.',
            'Hosted page, embed shell, email summary, and exported report should share headline, CTA, and result taxonomy vocabulary.',
            'Dark-mode default is required; light-mode export optional but generated from the same normalized token set.',
            'Accessibility checks must verify contrast for headline, body text, CTA, and score-band states.'
        ],
        'copy_rules': [
            'Report titles should be outcome-oriented rather than generic widget names.',
            'CTA copy should reflect the result state and user segment, not static global text.',
            'Recommendations should preserve the same strategic framing across inline, PDF, email, and CRM outputs.'
        ]
    },
    'embed_packaging': {
        'delivery_modes': [
            {
                'mode': 'script_embed',
                'description': 'Single script tag bootstraps iframe or shadow-DOM hosted runtime.',
                'required_config': ['publishedSlug', 'workspaceKey', 'containerSelector']
            },
            {
                'mode': 'iframe_embed',
                'description': 'Hosted widget served in isolated frame for maximum compatibility.',
                'required_config': ['publishedSlug', 'frameTitle']
            },
            {
                'mode': 'headless_runtime',
                'description': 'Advanced customers render UI shell but call WidgetOS runtime APIs for state, scoring, and result composition.',
                'required_config': ['publishedSlug', 'apiKey', 'originAllowlist']
            }
        ],
        'security_rules': [
            'Validate allowed origins for postMessage communication.',
            'Signed publish token required for privileged runtime actions.',
            'Embed config should never expose private CRM secrets or raw workspace credentials.',
            'Versioned runtime bundle should remain compatible with older published assets for a defined support window.'
        ],
        'observability': ['embed_loaded', 'embed_resized', 'embed_error', 'cross_origin_message_received', 'runtime_version_resolved']
    },
    'crm_handoff_payloads': {
        'destinations': ['hubspot', 'salesforce', 'webhook_generic'],
        'lead_payload_schema': {
            'type': 'object',
            'required': ['lead', 'project', 'result', 'attribution'],
            'properties': {
                'lead': {
                    'type': 'object',
                    'required': ['email'],
                    'properties': {
                        'email': {'type': 'string'},
                        'firstName': {'type': 'string'},
                        'lastName': {'type': 'string'},
                        'company': {'type': 'string'},
                        'role': {'type': 'string'},
                        'phone': {'type': 'string'}
                    }
                },
                'project': {
                    'type': 'object',
                    'required': ['workspaceId', 'projectId', 'widgetType', 'publishedAssetId'],
                    'properties': {
                        'workspaceId': {'type': 'string'},
                        'projectId': {'type': 'string'},
                        'widgetType': {'type': 'string'},
                        'publishedAssetId': {'type': 'string'},
                        'reportTemplateId': {'type': 'string'}
                    }
                },
                'result': {
                    'type': 'object',
                    'required': ['summaryTitle', 'summaryValue', 'band'],
                    'properties': {
                        'summaryTitle': {'type': 'string'},
                        'summaryValue': {'type': 'string'},
                        'band': {'type': 'string'},
                        'topRecommendations': {'type': 'array', 'items': {'type': 'string'}},
                        'ctaId': {'type': 'string'},
                        'reportUrl': {'type': 'string'}
                    }
                },
                'attribution': {
                    'type': 'object',
                    'properties': {
                        'source': {'type': 'string'},
                        'campaign': {'type': 'string'},
                        'utmMedium': {'type': 'string'},
                        'utmSource': {'type': 'string'},
                        'referrer': {'type': 'string'}
                    }
                },
                'consent': {'type': 'object'},
                'rawInputs': {'type': 'object'}
            }
        },
        'routing_rules': [
            'High-intent bands should route to sales queue and trigger follow-up CTA workflow.',
            'Lower-intent leads may route to nurture workflow with report link and category-specific follow-up.',
            'Webhook delivery should be idempotent using leadId plus publishedAssetId plus sessionId composite key.'
        ]
    },
    'publishing_workflow': {
        'states': ['draft', 'preview_ready', 'validation_failed', 'publish_ready', 'published', 'deprecated', 'archived'],
        'required_checks': [
            'spec validation passes',
            'engine validation passes',
            'branding tokens complete',
            'analytics bindings present',
            'report template selected when gate mode requires downloadable output',
            'crm destination resolved when follow-up automation enabled',
            'seo metadata present for hosted pages'
        ],
        'publish_outputs': ['hosted_page', 'embed_bundle', 'report_template_binding', 'crm_mapping_snapshot', 'asset_version_record']
    },
    'export_rules': {
        'downloads': ['pdf', 'png-summary-card', 'csv-results', 'json-result-payload'],
        'constraints': [
            'Exports should use the publish-time asset snapshot, not mutable draft config.',
            'PDF export should include generation timestamp, report title, summary card, recommendations, and CTA footer.',
            'CSV and JSON exports should exclude PII fields unless explicitly permitted by workspace settings.',
            'Exports should be access-controlled by signed URLs or authenticated user session.'
        ]
    },
    'quality_gates': {
        'validation_flags': [
            'missing_brand_snapshot',
            'missing_report_template',
            'missing_crm_mapping',
            'weak_result_summary',
            'cta_copy_mismatch',
            'missing_consent_copy',
            'untracked_embed_mode',
            'export_permission_gap'
        ],
        'release_checks': [
            'Golden-path preview test passes for seeded archetypes.',
            'Hosted page and embed render match the same result state.',
            'CRM payload contract validates for every enabled destination.',
            'PDF and email summaries preserve recommendation order and CTA identity.',
            'Analytics events exist for publish, report request, lead submit, and CTA click.'
        ]
    },
    'implementation_rules': [
        'Treat report generation as a first-class product path, not a post-processing afterthought.',
        'Store publish-time snapshots for theme tokens, CTA copy, and CRM mappings.',
        'Keep export builders pure and deterministic from result payload plus template plus brand snapshot.',
        'Do not let embed packaging bypass analytics or consent requirements.',
        'Every published asset should declare which report template and CRM mapping version it uses.'
    ]
}

json_path.write_text(json.dumps(reporting, indent=2))

md = "# NAITIVE WidgetOS Reporting and Publishing Instructions\n\n"
md += "## Purpose\n"
md += "This package defines the reporting, export, embed, and CRM delivery layer that completes the WidgetOS handoff path from result generation to distribution.\n\n"
md += "## Core Principles\n"
for p in reporting['overview']['principles']:
    md += f"- {p}\n"
md += "\n## Publishing Workflow\n"
for i, step in enumerate(reporting['publishing_workflow']['required_checks'], start=1):
    md += f"{i}. {step}\n"
md += "\n## Export Rules\n"
for rule in reporting['export_rules']['constraints']:
    md += f"- {rule}\n"
md += "\n## Implementation Rules\n"
for rule in reporting['implementation_rules']:
    md += f"- {rule}\n"
md_path.write_text(md)

wb = Workbook()
ws = wb.active
ws.title = 'Report Templates'
wb.create_sheet('Embed Modes')
wb.create_sheet('CRM Payloads')
wb.create_sheet('Publish Checklist')

thin = Side(style='thin', color='D0D0D0')
border = Border(top=thin, bottom=thin, left=thin, right=thin)
fill_header = PatternFill('solid', fgColor='EDEDED')
header_font = Font(name='Calibri', bold=True, size=12)
body_font = Font(name='Calibri', size=11)
muted_font = Font(name='Calibri', size=10, color='555555')

for sh in wb.worksheets:
    sh.column_dimensions['A'].width = 3
    sh.page_setup.orientation = 'landscape'
    sh.sheet_properties.pageSetUpPr.fitToPage = True
    sh.page_setup.fitToWidth = 1
    sh.page_setup.fitToHeight = 0
    sh.page_margins = PageMargins(left=0.4, right=0.4, top=0.5, bottom=0.5, header=0.2, footer=0.2)

# Report templates
ws['B2'] = 'NAITIVE WidgetOS Report Templates'
ws['B2'].font = Font(name='Calibri', bold=True, size=16)
ws['B3'] = 'Starter report and delivery templates for result distribution and sales handoff'
ws['B3'].font = muted_font
headers = ['Template ID', 'Report Type', 'Audience', 'Delivery Modes', 'Sections']
for idx, h in enumerate(headers, start=2):
    c = ws.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
for i, tmpl in enumerate(reporting['report_templates']['starter_templates'], start=6):
    vals = [tmpl['templateId'], tmpl['reportType'], tmpl['audience'], ', '.join(tmpl['deliveryModes']), ', '.join(tmpl['sections'])]
    for j, v in enumerate(vals, start=2):
        c = ws.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
for col, width in {'B':24, 'C':16, 'D':26, 'E':28, 'F':50}.items():
    ws.column_dimensions[col].width = width
report_table = Table(displayName='ReportTemplatesTable', ref=f'B5:F{5 + len(reporting["report_templates"]["starter_templates"])}')
report_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium9', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
ws.add_table(report_table)

# Embed modes
em = wb['Embed Modes']
em['B2'] = 'Embed Packaging Modes'
em['B2'].font = Font(name='Calibri', bold=True, size=16)
for idx, h in enumerate(['Mode', 'Description', 'Required Config'], start=2):
    c = em.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center')
for i, mode in enumerate(reporting['embed_packaging']['delivery_modes'], start=6):
    vals = [mode['mode'], mode['description'], ', '.join(mode['required_config'])]
    for j, v in enumerate(vals, start=2):
        c = em.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
em.column_dimensions['B'].width = 22
em.column_dimensions['C'].width = 46
em.column_dimensions['D'].width = 42
embed_table = Table(displayName='EmbedModesTable', ref=f'B5:D{5 + len(reporting["embed_packaging"]["delivery_modes"])}')
embed_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium4', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
em.add_table(embed_table)

# CRM payloads
crm = wb['CRM Payloads']
crm['B2'] = 'CRM Handoff Payloads'
crm['B2'].font = Font(name='Calibri', bold=True, size=16)
for idx, h in enumerate(['Section', 'Required Fields / Notes'], start=2):
    c = crm.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center')
crm_rows = [
    ('Destinations', ', '.join(reporting['crm_handoff_payloads']['destinations'])),
    ('Lead', 'email, firstName, lastName, company, role, phone'),
    ('Project', 'workspaceId, projectId, widgetType, publishedAssetId, reportTemplateId'),
    ('Result', 'summaryTitle, summaryValue, band, topRecommendations, ctaId, reportUrl'),
    ('Attribution', 'source, campaign, utmMedium, utmSource, referrer'),
    ('Routing Rules', ' | '.join(reporting['crm_handoff_payloads']['routing_rules']))
]
for i, row in enumerate(crm_rows, start=6):
    for j, v in enumerate(row, start=2):
        c = crm.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
crm.column_dimensions['B'].width = 26
crm.column_dimensions['C'].width = 84
crm_table = Table(displayName='CrmPayloadTable', ref=f'B5:C{5 + len(crm_rows)}')
crm_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium2', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
crm.add_table(crm_table)

# Publish checklist
pc = wb['Publish Checklist']
pc['B2'] = 'Publish Checklist'
pc['B2'].font = Font(name='Calibri', bold=True, size=16)
for idx, h in enumerate(['Check', 'Status', 'Owner'], start=2):
    c = pc.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center')
check_rows = [(check, 'Required', 'Platform') for check in reporting['publishing_workflow']['required_checks']] + [(flag, 'Guardrail', 'QA') for flag in reporting['quality_gates']['validation_flags']]
for i, row in enumerate(check_rows, start=6):
    for j, v in enumerate(row, start=2):
        c = pc.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
pc.column_dimensions['B'].width = 60
pc.column_dimensions['C'].width = 16
pc.column_dimensions['D'].width = 16
check_table = Table(displayName='PublishChecklistTable', ref=f'B5:D{5 + len(check_rows)}')
check_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium6', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
pc.add_table(check_table)

wb.save(xlsx_path)
print(f'Wrote {json_path}')
print(f'Wrote {md_path}')
print(f'Wrote {xlsx_path}')
