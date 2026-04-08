import json
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.worksheet.page import PageMargins

root = Path('/home/user/workspace')
json_path = root / 'naitive_widgetos_engine_pack.json'
xlsx_path = root / 'naitive_widgetos_engine_reference.xlsx'
md_path = root / 'naitive_widgetos_engine_instructions.md'

engine = {
    'overview': {
        'name': 'NAITIVE WidgetOS Engine Layer',
        'goal': 'Define the execution logic, rendering behavior, analytics instrumentation, result schemas, and validation framework that turn builder specs into reliable interactive widgets.',
        'principles': [
            'The engine must be deterministic where possible and explicit where AI assistance is used.',
            'Scoring, recommendation, and output generation should be serializable and testable from config.',
            'Renderer behavior must be governed by a component contract rather than ad hoc UI logic.',
            'Every important user action and engine transition must emit analytics events.',
            'Every generated result should pass structural and content validation before publish.'
        ]
    },
    'scoring_dsl': {
        'description': 'Config-driven schema for computing scores, bands, derived metrics, and recommendation triggers.',
        'schema': {
            'type': 'object',
            'required': ['version', 'inputs', 'metrics', 'scorecards'],
            'properties': {
                'version': {'type': 'string'},
                'inputs': {
                    'type': 'array',
                    'items': {
                        'type': 'object',
                        'required': ['key', 'valueType'],
                        'properties': {
                            'key': {'type': 'string'},
                            'valueType': {'type': 'string', 'enum': ['number', 'string', 'boolean', 'string[]']},
                            'defaultValue': {}
                        }
                    }
                },
                'metrics': {
                    'type': 'array',
                    'items': {
                        'type': 'object',
                        'required': ['key', 'formula'],
                        'properties': {
                            'key': {'type': 'string'},
                            'formula': {'type': 'string'},
                            'label': {'type': 'string'},
                            'format': {'type': 'string'}
                        }
                    }
                },
                'scorecards': {
                    'type': 'array',
                    'items': {
                        'type': 'object',
                        'required': ['key', 'method', 'range'],
                        'properties': {
                            'key': {'type': 'string'},
                            'method': {'type': 'string', 'enum': ['weighted_sum', 'band_lookup', 'rule_accumulator']},
                            'range': {'type': 'object'},
                            'weights': {'type': 'object'},
                            'rules': {'type': 'array', 'items': {'type': 'object'}},
                            'bands': {'type': 'array', 'items': {'type': 'object'}}
                        }
                    }
                },
                'derivedOutputs': {
                    'type': 'array',
                    'items': {'type': 'object'}
                }
            }
        },
        'operators': ['+', '-', '*', '/', 'min', 'max', 'clamp', 'if', 'and', 'or', 'not', 'round'],
        'example': {
            'version': '1.0',
            'inputs': [
                {'key': 'automation_maturity', 'valueType': 'number', 'defaultValue': 0},
                {'key': 'data_centralization', 'valueType': 'number', 'defaultValue': 0},
                {'key': 'team_buy_in', 'valueType': 'number', 'defaultValue': 0},
                {'key': 'security_constraints', 'valueType': 'number', 'defaultValue': 0}
            ],
            'metrics': [
                {'key': 'execution_readiness', 'label': 'Execution Readiness', 'formula': 'round((automation_maturity*0.35)+(data_centralization*0.35)+(team_buy_in*0.3), 1)', 'format': 'number'}
            ],
            'scorecards': [
                {
                    'key': 'overall_readiness',
                    'method': 'weighted_sum',
                    'range': {'min': 0, 'max': 100},
                    'weights': {
                        'automation_maturity': 0.30,
                        'data_centralization': 0.30,
                        'team_buy_in': 0.20,
                        'security_constraints': -0.20
                    },
                    'bands': [
                        {'min': 0, 'max': 39, 'label': 'Early'},
                        {'min': 40, 'max': 69, 'label': 'Emerging'},
                        {'min': 70, 'max': 100, 'label': 'Ready'}
                    ]
                }
            ]
        }
    },
    'recommendation_rules': {
        'description': 'Rule format for converting metrics and score outcomes into prioritized recommendations, warnings, and CTAs.',
        'schema': {
            'type': 'object',
            'required': ['version', 'rules'],
            'properties': {
                'version': {'type': 'string'},
                'rules': {
                    'type': 'array',
                    'items': {
                        'type': 'object',
                        'required': ['id', 'priority', 'when', 'actions'],
                        'properties': {
                            'id': {'type': 'string'},
                            'priority': {'type': 'number'},
                            'when': {'type': 'string'},
                            'actions': {
                                'type': 'array',
                                'items': {
                                    'type': 'object',
                                    'required': ['type', 'title'],
                                    'properties': {
                                        'type': {'type': 'string', 'enum': ['recommendation', 'warning', 'cta', 'report_section']},
                                        'title': {'type': 'string'},
                                        'body': {'type': 'string'},
                                        'payload': {'type': 'object'}
                                    }
                                }
                            },
                            'stopProcessing': {'type': 'boolean'}
                        }
                    }
                }
            }
        },
        'example_rule': {
            'id': 'low_data_foundation',
            'priority': 10,
            'when': 'data_centralization < 4 or overall_readiness < 40',
            'actions': [
                {
                    'type': 'recommendation',
                    'title': 'Strengthen data foundations before broad AI rollout',
                    'body': 'Prioritize centralizing core operational data and access controls before attempting advanced AI workflows.'
                },
                {
                    'type': 'cta',
                    'title': 'Book an AI readiness workshop',
                    'body': 'Get a guided roadmap for improving AI readiness in the next 90 days.'
                }
            ],
            'stopProcessing': False
        }
    },
    'renderer_contract': {
        'supported_components': [
            {
                'component': 'text',
                'inputBehavior': 'free text',
                'validation': ['minLength', 'maxLength', 'pattern'],
                'analyticsEvents': ['field_focus', 'field_blur', 'field_change']
            },
            {
                'component': 'textarea',
                'inputBehavior': 'long-form text',
                'validation': ['minLength', 'maxLength'],
                'analyticsEvents': ['field_focus', 'field_blur', 'field_change']
            },
            {
                'component': 'number',
                'inputBehavior': 'numeric input with optional stepper',
                'validation': ['min', 'max', 'step'],
                'analyticsEvents': ['field_focus', 'field_blur', 'field_change']
            },
            {
                'component': 'select',
                'inputBehavior': 'single choice from list',
                'validation': ['required'],
                'analyticsEvents': ['field_open', 'field_select']
            },
            {
                'component': 'multi_select',
                'inputBehavior': 'multiple discrete options',
                'validation': ['minSelections', 'maxSelections'],
                'analyticsEvents': ['field_open', 'field_select']
            },
            {
                'component': 'radio',
                'inputBehavior': 'single explicit choice',
                'validation': ['required'],
                'analyticsEvents': ['field_select']
            },
            {
                'component': 'slider',
                'inputBehavior': 'bounded numeric range',
                'validation': ['min', 'max', 'step'],
                'analyticsEvents': ['field_change']
            },
            {
                'component': 'boolean',
                'inputBehavior': 'binary toggle',
                'validation': [],
                'analyticsEvents': ['field_change']
            }
        ],
        'step_behavior': {
            'single_page': ['render all fields at once', 'show sticky CTA', 'allow inline validation'],
            'multi_step': ['render one step at a time', 'persist step state', 'emit step_view and step_advance events'],
            'simulation': ['render dynamic prompt/response blocks', 'support AI-generated intermediate feedback', 'persist transcript state']
        },
        'result_behavior': [
            'Compute metrics before rendering result state',
            'Resolve recommendation rules in priority order',
            'Render summary card first',
            'Render detail sections next',
            'Gate downloadable report or advanced section when configured',
            'Emit result_rendered event after successful composition'
        ]
    },
    'analytics_taxonomy': {
        'builder_events': [
            'builder_opened',
            'prompt_submitted',
            'prompt_interpreted',
            'concepts_generated',
            'concept_selected',
            'spec_generated',
            'spec_edited',
            'preview_requested',
            'preview_generated',
            'publish_requested',
            'publish_succeeded',
            'publish_failed'
        ],
        'runtime_events': [
            'widget_page_view',
            'widget_started',
            'step_viewed',
            'field_interacted',
            'step_advanced',
            'gate_viewed',
            'lead_submitted',
            'calculation_completed',
            'result_rendered',
            'report_requested',
            'cta_clicked',
            'widget_completed'
        ],
        'required_payload_fields': ['workspaceId', 'projectId', 'publishedAssetId', 'sessionId', 'eventType', 'timestamp'],
        'recommended_payload_fields': ['stepId', 'fieldKey', 'widgetType', 'complexityTier', 'gateMode', 'resultBand', 'ctaId']
    },
    'result_schema': {
        'type': 'object',
        'required': ['summaryCard', 'metrics', 'recommendations', 'sections'],
        'properties': {
            'summaryCard': {
                'type': 'object',
                'required': ['title', 'value', 'label'],
                'properties': {
                    'title': {'type': 'string'},
                    'value': {},
                    'label': {'type': 'string'},
                    'band': {'type': 'string'},
                    'supportingText': {'type': 'string'}
                }
            },
            'metrics': {'type': 'array', 'items': {'type': 'object'}},
            'recommendations': {'type': 'array', 'items': {'type': 'object'}},
            'warnings': {'type': 'array', 'items': {'type': 'object'}},
            'sections': {'type': 'array', 'items': {'type': 'object'}},
            'cta': {'type': 'object'},
            'reportData': {'type': 'object'}
        }
    },
    'report_schema': {
        'type': 'object',
        'required': ['reportTitle', 'recipient', 'generatedAt', 'sections'],
        'properties': {
            'reportTitle': {'type': 'string'},
            'recipient': {'type': 'object'},
            'generatedAt': {'type': 'string'},
            'summary': {'type': 'string'},
            'sections': {'type': 'array', 'items': {'type': 'object'}},
            'appendix': {'type': 'array', 'items': {'type': 'object'}},
            'cta': {'type': 'object'}
        }
    },
    'validation_framework': {
        'pre_publish_checks': [
            'Every required widget spec section exists',
            'Every field key is unique within the widget',
            'Every formula references defined inputs or metrics only',
            'Every recommendation rule parses successfully',
            'Capture fields include at least email when gateMode is not none',
            'Theme tokens include required surface/text/accent values',
            'Summary card can be derived from current scoring config',
            'At least one CTA or follow-up action exists when gateMode is enabled'
        ],
        'preview_checks': [
            'Seed input produces a non-empty result object',
            'Metrics and score bands resolve without null reference errors',
            'Recommendation list resolves in deterministic order',
            'No result section exceeds configured max length',
            'No required result field is missing'
        ],
        'quality_flags': [
            'generic_copy',
            'duplicate_recommendation',
            'empty_section',
            'invalid_formula_reference',
            'missing_cta',
            'weak_gate_copy',
            'overcomplex_flow'
        ]
    },
    'engine_test_fixtures': [
        {
            'name': 'readiness_scorecard_nominal',
            'widgetSlug': 'ai-readiness-scorecard',
            'input': {
                'automation_maturity': 6,
                'data_centralization': 5,
                'team_buy_in': 7,
                'security_constraints': 3
            },
            'expected': {
                'summaryBand': 'Emerging',
                'minRecommendations': 2
            }
        },
        {
            'name': 'roi_calculator_high_return',
            'widgetSlug': 'ai-roi-calculator',
            'input': {
                'team_size': 25,
                'average_fully_loaded_cost': 85000,
                'hours_per_week_on_task': 12,
                'automation_percentage': 0.35,
                'implementation_cost': 18000,
                'monthly_ai_software_cost': 2500
            },
            'expected': {
                'paybackPeriodMaxMonths': 12,
                'roiPositive': True
            }
        }
    ],
    'implementation_rules': [
        'Build a pure engine evaluator that can run in tests without UI rendering.',
        'Keep formula evaluation sandboxed and restricted to the documented DSL operators.',
        'Renderer components must consume normalized config only, never raw prompt artifacts.',
        'Analytics emission should be centralized in helpers to avoid payload drift.',
        'Validation must run both on preview and on publish.'
    ]
}

json_path.write_text(json.dumps(engine, indent=2))

md = "# NAITIVE WidgetOS Engine Instructions\n\n"
md += "## Purpose\n"
md += "This package defines how builder specs become executable widgets through scoring logic, renderer rules, analytics events, result schemas, and validation.\n\n"
md += "## Core Principles\n"
for p in engine['overview']['principles']:
    md += f"- {p}\n"
md += "\n## Engine Responsibilities\n"
md += "1. Evaluate formulas and scorecards.\n"
md += "2. Resolve recommendation rules.\n"
md += "3. Render runtime config into widget UI behavior.\n"
md += "4. Emit analytics events for builder and runtime states.\n"
md += "5. Generate result objects and report payloads.\n"
md += "6. Validate preview and publish readiness.\n\n"
md += "## Validation Rules\n"
for r in engine['validation_framework']['pre_publish_checks']:
    md += f"- {r}\n"
md += "\n## Engine Build Rules\n"
for r in engine['implementation_rules']:
    md += f"- {r}\n"
md_path.write_text(md)

wb = Workbook()
ws = wb.active
ws.title = 'Scoring DSL'
wb.create_sheet('Renderer Contracts')
wb.create_sheet('Analytics Events')
wb.create_sheet('Validation Rules')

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

# Scoring sheet
ws['B2'] = 'Scoring DSL Reference'
ws['B2'].font = Font(name='Calibri', bold=True, size=16)
ws['B3'] = 'Execution grammar for formulas, scorecards, and recommendation triggers'
ws['B3'].font = muted_font
headers = ['Section', 'Details']
for idx, h in enumerate(headers, start=2):
    c = ws.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center')
scoring_rows = [
    ('operators', ', '.join(engine['scoring_dsl']['operators'])),
    ('metric keys', ', '.join([m['key'] for m in engine['scoring_dsl']['example']['metrics']])),
    ('scorecard methods', 'weighted_sum, band_lookup, rule_accumulator'),
    ('example scorecard key', engine['scoring_dsl']['example']['scorecards'][0]['key'])
]
for i, row in enumerate(scoring_rows, start=6):
    for j, v in enumerate(row, start=2):
        c = ws.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
ws.column_dimensions['B'].width = 24
ws.column_dimensions['C'].width = 84
score_table = Table(displayName='EngineScoringDslTable', ref=f'B5:C{5 + len(scoring_rows)}')
score_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium9', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
ws.add_table(score_table)

# Renderer sheet
rc = wb['Renderer Contracts']
rc['B2'] = 'Renderer Contracts'
rc['B2'].font = Font(name='Calibri', bold=True, size=16)
for idx, h in enumerate(['Component', 'Input Behavior', 'Validation', 'Analytics Events'], start=2):
    c = rc.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center', wrap_text=True)
for i, comp in enumerate(engine['renderer_contract']['supported_components'], start=6):
    vals = [comp['component'], comp['inputBehavior'], ', '.join(comp['validation']), ', '.join(comp['analyticsEvents'])]
    for j, v in enumerate(vals, start=2):
        c = rc.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
for col, width in {'B':18, 'C':28, 'D':28, 'E':28}.items():
    rc.column_dimensions[col].width = width
renderer_table = Table(displayName='EngineRendererContractsTable', ref=f'B5:E{5 + len(engine["renderer_contract"]["supported_components"])}')
renderer_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium4', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
rc.add_table(renderer_table)

# Analytics sheet
ae = wb['Analytics Events']
ae['B2'] = 'Analytics Event Taxonomy'
ae['B2'].font = Font(name='Calibri', bold=True, size=16)
for idx, h in enumerate(['Event Group', 'Events'], start=2):
    c = ae.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center')
analytics_rows = [
    ('builder_events', ', '.join(engine['analytics_taxonomy']['builder_events'])),
    ('runtime_events', ', '.join(engine['analytics_taxonomy']['runtime_events'])),
    ('required_payload_fields', ', '.join(engine['analytics_taxonomy']['required_payload_fields'])),
    ('recommended_payload_fields', ', '.join(engine['analytics_taxonomy']['recommended_payload_fields']))
]
for i, row in enumerate(analytics_rows, start=6):
    for j, v in enumerate(row, start=2):
        c = ae.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
ae.column_dimensions['B'].width = 26
ae.column_dimensions['C'].width = 86
analytics_table = Table(displayName='EngineAnalyticsEventsTable', ref=f'B5:C{5 + len(analytics_rows)}')
analytics_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium2', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
ae.add_table(analytics_table)

# Validation sheet
vr = wb['Validation Rules']
vr['B2'] = 'Validation Rules'
vr['B2'].font = Font(name='Calibri', bold=True, size=16)
for idx, h in enumerate(['Check Type', 'Rule'], start=2):
    c = vr.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center')
validation_rows = []
for rule in engine['validation_framework']['pre_publish_checks']:
    validation_rows.append(('pre_publish', rule))
for rule in engine['validation_framework']['preview_checks']:
    validation_rows.append(('preview', rule))
for rule in engine['validation_framework']['quality_flags']:
    validation_rows.append(('quality_flag', rule))
for i, row in enumerate(validation_rows, start=6):
    for j, v in enumerate(row, start=2):
        c = vr.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
vr.column_dimensions['B'].width = 22
vr.column_dimensions['C'].width = 90
validation_table = Table(displayName='EngineValidationRulesTable', ref=f'B5:C{5 + len(validation_rows)}')
validation_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium9', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
vr.add_table(validation_table)

wb.save(xlsx_path)
print(f'Wrote {json_path}')
print(f'Wrote {md_path}')
print(f'Wrote {xlsx_path}')
