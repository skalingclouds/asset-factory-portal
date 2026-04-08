import json
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.worksheet.hyperlink import Hyperlink
from openpyxl.worksheet.dimensions import ColumnDimension
from openpyxl.styles import PatternFill
from openpyxl.worksheet.page import PageMargins

root = Path('/home/user/workspace')
json_path = root / 'naitive_widget_platform_build_brief.json'
xlsx_path = root / 'naitive_widget_platform_backlog.xlsx'

accent = '111111'
header_fill = 'EDEDED'
sub_fill = 'F7F7F7'
border_color = 'D0D0D0'
text_gray = '555555'
link_blue = '0000FF'

product = {
    'document_title': 'NAITIVE WidgetOS Source of Truth',
    'version': 'v1.0',
    'date': '2026-03-09',
    'owner': 'Chris Skaling / NAITIVE',
    'positioning': 'AI-native platform for generating branded interactive leadgen widgets, tools, calculators, analyzers, and simulations focused on AI adoption, automation, and AI-enabled business workflows.',
    'thesis': [
        'Interactive utility converts better than static lead magnets because users receive immediate value before being asked to convert.',
        'AI-native builder workflows should start from plain-English intent and generate widget concepts, logic, branding, and deployment artifacts automatically.',
        'The platform should behave like a demand-generation factory: research opportunities, generate assets, publish quickly, and optimize based on conversion and usage signals.'
    ],
    'reference_patterns': [
        {
            'name': 'WrapifAI',
            'url': 'https://wrapifai.com',
            'pattern_summary': 'Prompt-to-tool builder for no-code AI mini-tools focused on SEO, lead capture, embedding, customization, and backend extensibility.',
            'design_lessons': [
                'Lead with a prompt box that asks what tool the user wants to create.',
                'Keep the creation flow short: describe, generate, customize, publish.',
                'Treat embed/share as first-class distribution paths.',
                'Support backend actions like email notifications and webhooks so tools are conversion-capable, not just decorative.'
            ]
        },
        {
            'name': 'TryFreeTool',
            'url': 'https://tryfreetool.com/',
            'pattern_summary': 'Directory-style collection of simple AI-powered utility tools organized for organic discovery and fast usage.',
            'design_lessons': [
                'A searchable gallery of narrow tools can compound SEO and discovery.',
                'Each tool should deliver value immediately with low friction.',
                'Category pages and industry-specific tool pages can create scalable long-tail acquisition surfaces.',
                'Template reuse matters more than bespoke builds for expanding coverage quickly.'
            ]
        }
    ],
    'personas': [
        {
            'name': 'Agency Builder',
            'needs': ['Launch multiple branded widgets fast', 'White-label outputs', 'Reuse winning templates across clients', 'Capture and route qualified leads']
        },
        {
            'name': 'Growth Marketer',
            'needs': ['Find SEO-friendly interactive opportunities', 'Improve conversion rates', 'Run campaign-specific tools', 'Measure starts, completions, and leads']
        },
        {
            'name': 'Founder/Operator',
            'needs': ['Create differentiated acquisition assets', 'Move quickly without heavy setup', 'Look premium by default', 'Tie usage to pipeline value']
        }
    ],
    'widget_categories': [
        {
            'category': 'Diagnostic',
            'examples': ['AI Readiness Scorecard', 'AI Ops Maturity Audit', 'RAG Readiness Checker'],
            'conversion': 'Unlock full score breakdown and roadmap via email gate'
        },
        {
            'category': 'Calculator',
            'examples': ['AI ROI Calculator', 'Support Automation Savings Estimator', 'Agent Deployment Cost Calculator'],
            'conversion': 'Deliver savings model and downloadable business case'
        },
        {
            'category': 'Recommendation',
            'examples': ['Best AI Stack Recommender', 'LLM Model Selection Advisor', 'AI Use-Case Matcher'],
            'conversion': 'Gate detailed recommendations or vendor shortlist'
        },
        {
            'category': 'Planning',
            'examples': ['90-Day AI Adoption Planner', 'AI Agent Rollout Roadmap Builder', 'AI Experiment Backlog Generator'],
            'conversion': 'Email the full plan and CTA to book strategy session'
        },
        {
            'category': 'Simulation',
            'examples': ['AI Sales Objection Simulator', 'Support Escalation Simulator', 'Prompt Quality Battle Tester'],
            'conversion': 'Deliver scored recap, coaching, and follow-up CTA'
        },
        {
            'category': 'Benchmark',
            'examples': ['AI Maturity Benchmark', 'Automation Gap Benchmark', 'AI Risk Posture Benchmark'],
            'conversion': 'Gate peer comparison and improvement plan'
        }
    ],
    'core_systems': [
        {
            'system': 'SEO Widget Researcher Agent',
            'purpose': 'Discover high-intent search opportunities and recommend widget ideas by intent, channel, and conversion potential.',
            'key_capabilities': ['Keyword opportunity discovery', 'SERP intent classification', 'Opportunity scoring', 'Title and angle generation', 'One-click handoff into builder']
        },
        {
            'system': 'Natural Language Widget Builder',
            'purpose': 'Turn plain-English prompts into structured widget concepts, flows, logic, and requirements.',
            'key_capabilities': ['Prompt interpretation', 'Concept generation', 'Input/output schema drafting', 'Assumption surfacing', 'Editable spec generation']
        },
        {
            'system': 'Widget Generator Engine',
            'purpose': 'Compile specs into deployable hosted pages and embeddable widgets with analytics and lead capture.',
            'key_capabilities': ['Component generation', 'Logic compilation', 'Result-state rendering', 'Hosted page output', 'Embed package output']
        },
        {
            'system': 'Branding Harvester',
            'purpose': 'Ingest a company URL and infer a usable brand kit for default theming and copy alignment.',
            'key_capabilities': ['Logo discovery', 'Color extraction', 'Style token mapping', 'Accessibility-safe theme normalization', 'Tone hints']
        },
        {
            'system': 'Complexity Engine',
            'purpose': 'Score builds XS-XXL for pricing, routing, expectations, and implementation planning.',
            'key_capabilities': ['Dimension scoring', 'Complexity explanation', 'Routing to manual review', 'Estimate generation']
        },
        {
            'system': 'Surprise Me AI',
            'purpose': 'Generate differentiated widget concepts from sparse business context.',
            'key_capabilities': ['Creative ideation', 'Industry pain synthesis', 'Value proposition generation', 'Fast-launch versus premium concept variants']
        }
    ],
    'architecture': {
        'frontend': ['Next.js', 'TypeScript', 'Tailwind', 'shadcn/ui', 'Embeddable widget runtime'],
        'backend': ['Node/TypeScript services', 'Postgres', 'Redis/queue', 'Object storage', 'Event bus'],
        'ai_layer': ['Structured generation', 'Prompt routing', 'Evaluation and guardrails', 'Caching', 'Spec-to-code transforms'],
        'services': [
            'Auth and Workspace Service',
            'Brand Enrichment Service',
            'Widget Spec Service',
            'Widget Generation Service',
            'Publishing Service',
            'Lead Capture and Integrations Service',
            'Analytics and Experimentation Service',
            'Report Generation Service'
        ]
    },
    'design_standards': {
        'visual_direction': 'Dark-mode first, black/white minimalism, shadcn-inspired structure, high-contrast typography, restrained motion, premium SaaS feel.',
        'rules': [
            'One accent color max by default, with brand override when a brand kit exists.',
            'Results should feel like intelligence dashboards, not quizzes.',
            'Use natural-language and command-bar patterns where possible.',
            'Accessibility is non-negotiable for contrast, spacing, and form readability.'
        ]
    },
    'v1_scope': {
        'must_have': [
            'Prompt-to-widget concept generation',
            'Editable spec view',
            'Five to eight AI-focused archetypes',
            'Hosted page publishing',
            'Embeddable widget publishing',
            'Lead gate configuration',
            'Brand import from URL',
            'Result/report delivery',
            'Analytics for starts, completions, and conversions',
            'Template save/clone',
            'Complexity scoring XS-XXL'
        ],
        'phase_two': [
            'Benchmark datasets',
            'Deep CRM integrations',
            'Advanced experiment engine',
            'Agency white-label control plane',
            'Autonomous optimization loops',
            'Live-data XXL widgets'
        ]
    }
}

milestones = [
    {
        'id': 'M1', 'name': 'Foundation', 'goal': 'Stand up the app shell, data model, design system, and event pipeline.',
        'exit_criteria': 'Internal users can create workspaces and projects; event tracking works; the UI shell is stable.'
    },
    {
        'id': 'M2', 'name': 'Prompt-to-Spec Builder', 'goal': 'Convert natural-language inputs into selectable concepts and editable specs.',
        'exit_criteria': 'A prompt reliably returns multiple concepts, structured specs, and complexity scores.'
    },
    {
        'id': 'M3', 'name': 'Generator Engine', 'goal': 'Generate working widget experiences for core archetypes.',
        'exit_criteria': 'At least five archetypes can be generated and tested end-to-end.'
    },
    {
        'id': 'M4', 'name': 'Branding Integration', 'goal': 'Translate a company URL into usable design tokens and brand-safe UI.',
        'exit_criteria': 'Generated widgets can render in default or branded mode with manual corrections.'
    },
    {
        'id': 'M5', 'name': 'Lead Capture and Follow-Up', 'goal': 'Turn usage into structured leads and send actionable follow-up outputs.',
        'exit_criteria': 'Lead capture, result delivery, and routing payloads are production-usable.'
    },
    {
        'id': 'M6', 'name': 'SEO Research Agent', 'goal': 'Recommend which widgets to build next using search-intent intelligence.',
        'exit_criteria': 'Users can move from opportunity brief directly into builder generation.'
    },
    {
        'id': 'M7', 'name': 'Template Library and Remixing', 'goal': 'Create a reusable library and remix flow for scale.',
        'exit_criteria': 'Winning widgets are cloneable, searchable, and reusable across contexts.'
    },
    {
        'id': 'M8', 'name': 'Optimization Layer', 'goal': 'Measure funnel performance and generate conversion improvement suggestions.',
        'exit_criteria': 'The platform can detect weak points and propose measurable tests.'
    },
    {
        'id': 'M9', 'name': 'Agency Expansion', 'goal': 'Support multi-client and white-label operating models.',
        'exit_criteria': 'One operator can manage multiple brands, clients, and reporting surfaces.'
    }
]

backlog = [
    ['B-001', 'M1', 'Platform', 'Initialize monorepo and app packages', 'Set up web app, shared UI package, widget runtime package, and server package.', 'P0', 'Open', 'None', 'Monorepo builds locally and in CI'],
    ['B-002', 'M1', 'Platform', 'Provision environments and secrets strategy', 'Define dev, staging, and production environment conventions.', 'P0', 'Open', 'B-001', 'Environment matrix documented and bootstrapped'],
    ['B-003', 'M1', 'Auth', 'Implement authentication and workspace creation', 'Support user auth and first-workspace onboarding.', 'P0', 'Open', 'B-001', 'Authenticated user can create workspace'],
    ['B-004', 'M1', 'Data', 'Create initial Postgres schema', 'Add tables for workspaces, brand profiles, widget projects, specs, versions, published assets, and events.', 'P0', 'Open', 'B-001', 'Schema migrations apply cleanly'],
    ['B-005', 'M1', 'Design System', 'Create token system and dark-mode base theme', 'Implement neutral palette, spacing scale, typography scale, and card/panel primitives.', 'P0', 'Open', 'B-001', 'Theme is consistent across shell screens'],
    ['B-006', 'M1', 'Shell', 'Build command-style navigation shell', 'Create workspace switcher, left nav, top command input, and project shell.', 'P1', 'Open', 'B-003,B-005', 'Users can navigate core surfaces'],
    ['B-007', 'M1', 'Analytics', 'Implement event ingestion baseline', 'Track app events for builder starts, publishes, and widget interactions.', 'P0', 'Open', 'B-004', 'Events persist and are queryable'],
    ['B-008', 'M2', 'Builder', 'Create prompt intake surface', 'Single high-signal prompt UI with examples and mode toggles.', 'P0', 'Open', 'B-006', 'Prompt input is usable on desktop and mobile'],
    ['B-009', 'M2', 'AI', 'Build prompt interpretation pipeline', 'Translate plain-English prompt into structured intent fields.', 'P0', 'Open', 'B-008,B-004', 'Interpretation returns deterministic schema'],
    ['B-010', 'M2', 'AI', 'Generate three concept variants', 'Return alternative widget concepts with value prop and fit rationale.', 'P0', 'Open', 'B-009', 'At least three concepts shown with clear differences'],
    ['B-011', 'M2', 'Builder', 'Create concept selection view', 'Let users compare ideas and choose one to continue.', 'P0', 'Open', 'B-010', 'Selected concept feeds spec generation'],
    ['B-012', 'M2', 'AI', 'Generate editable widget spec', 'Produce inputs, outputs, logic, gate, CTA, and report definition.', 'P0', 'Open', 'B-011', 'Spec is editable and versioned'],
    ['B-013', 'M2', 'Complexity', 'Implement XS-XXL complexity scoring', 'Score input complexity, branching, AI depth, integrations, and output richness.', 'P0', 'Open', 'B-012', 'Complexity with explanation appears in spec'],
    ['B-014', 'M2', 'Builder', 'Persist assumptions and versions', 'Store generated assumptions and revision history.', 'P1', 'Open', 'B-012', 'Users can review previous versions'],
    ['B-015', 'M3', 'Generator', 'Create widget renderer framework', 'Render inputs, steps, validation, and result states from config.', 'P0', 'Open', 'B-012', 'Renderer supports config-driven output'],
    ['B-016', 'M3', 'Generator', 'Implement scoring and recommendation engine', 'Support weighted scores, conditional branches, and segmented recommendations.', 'P0', 'Open', 'B-015', 'Logic engine matches spec behavior'],
    ['B-017', 'M3', 'Generator', 'Build archetype: AI readiness scorecard', 'Deliver complete widget with scoring and roadmap.', 'P0', 'Open', 'B-016', 'Readiness widget is production-quality'],
    ['B-018', 'M3', 'Generator', 'Build archetype: ROI calculator', 'Deliver financial output widget with assumptions and CTA.', 'P0', 'Open', 'B-016', 'ROI widget calculates and renders results'],
    ['B-019', 'M3', 'Generator', 'Build archetype: support savings estimator', 'Deliver support automation savings experience.', 'P0', 'Open', 'B-016', 'Estimator produces plausible outputs'],
    ['B-020', 'M3', 'Generator', 'Build archetype: use-case prioritizer', 'Create planning-oriented recommendation experience.', 'P1', 'Open', 'B-016', 'Prioritizer returns ranked recommendations'],
    ['B-021', 'M3', 'Generator', 'Build archetype: objection simulator', 'Create simulation flow with AI scoring.', 'P1', 'Open', 'B-016', 'Simulator returns scored feedback'],
    ['B-022', 'M3', 'Publishing', 'Generate hosted page output', 'Wrap widgets in SEO-friendly hosted pages.', 'P0', 'Open', 'B-015', 'Hosted page deploys with metadata'],
    ['B-023', 'M3', 'Publishing', 'Generate embeddable runtime', 'Package widgets for script or iframe embed.', 'P0', 'Open', 'B-022', 'Embed works on external site'],
    ['B-024', 'M3', 'QA', 'Build preview and test harness', 'Preview generated widgets against sample payloads.', 'P1', 'Open', 'B-015', 'Team can review before publish'],
    ['B-025', 'M4', 'Branding', 'Create company URL intake', 'Accept company URL during project setup or later edit.', 'P0', 'Open', 'B-006', 'URL can be stored and re-run'],
    ['B-026', 'M4', 'Branding', 'Extract logo and palette candidates', 'Run fetch and inference to identify logo and primary colors.', 'P0', 'Open', 'B-025', 'Brand assets are returned with confidence'],
    ['B-027', 'M4', 'Branding', 'Map brand kit to theme tokens', 'Normalize extracted brand data to component-safe theme values.', 'P0', 'Open', 'B-026,B-005', 'Theme tokens pass contrast checks'],
    ['B-028', 'M4', 'Branding', 'Create brand review and override UI', 'Allow manual correction of brand choices before publish.', 'P1', 'Open', 'B-027', 'User can edit logo, color, and accent settings'],
    ['B-029', 'M5', 'Lead Capture', 'Build gate placement configuration', 'Support hard gate, soft gate, and post-result gate rules.', 'P0', 'Open', 'B-015', 'Gate timing is configurable'],
    ['B-030', 'M5', 'Lead Capture', 'Store leads with response context', 'Persist contact info plus structured answers and derived values.', 'P0', 'Open', 'B-029,B-004', 'Lead record is usable by downstream systems'],
    ['B-031', 'M5', 'Follow-up', 'Generate result email delivery', 'Send users their summary or report after form completion.', 'P0', 'Open', 'B-030', 'Email includes correct result context'],
    ['B-032', 'M5', 'Integrations', 'Create webhook payloads and CRM-ready shape', 'Emit structured events and lead payloads for external systems.', 'P1', 'Open', 'B-030', 'Payload contract documented and tested'],
    ['B-033', 'M5', 'Scoring', 'Add lead scoring rules', 'Use persona, company size, result severity, and engagement to score leads.', 'P1', 'Open', 'B-030', 'Leads receive a usable priority score'],
    ['B-034', 'M6', 'Research', 'Model opportunity brief schema', 'Define query, intent, difficulty, value, and recommended widget type.', 'P0', 'Open', 'B-004', 'Opportunity schema stable'],
    ['B-035', 'M6', 'Research', 'Build query discovery and SERP classification', 'Collect opportunity ideas and classify them by likely user intent.', 'P0', 'Open', 'B-034', 'Intent labels are stored'],
    ['B-036', 'M6', 'Research', 'Rank opportunities', 'Score opportunities by demand, novelty, and conversion fit.', 'P0', 'Open', 'B-035', 'Top-ranked briefs feel actionable'],
    ['B-037', 'M6', 'Research', 'Create research dashboard', 'List recommended widgets and let users launch generation.', 'P1', 'Open', 'B-036', 'Brief-to-builder handoff works'],
    ['B-038', 'M7', 'Library', 'Persist templates and archetypes', 'Save finished widgets into a searchable internal library.', 'P0', 'Open', 'B-022', 'Templates are reusable'],
    ['B-039', 'M7', 'Library', 'Add tagging and search', 'Support category, persona, industry, and complexity filtering.', 'P1', 'Open', 'B-038', 'Users can find relevant templates quickly'],
    ['B-040', 'M7', 'Builder', 'Create remix workflow', 'Allow existing widget to be adapted for new audience or offer.', 'P1', 'Open', 'B-038,B-012', 'Remix creates new version, not overwrite'],
    ['B-041', 'M7', 'AI', 'Implement Surprise Me mode', 'Generate novel concepts from industry and offer context.', 'P1', 'Open', 'B-010', 'Results feel meaningfully different from templates'],
    ['B-042', 'M8', 'Analytics', 'Build widget funnel dashboards', 'Track visits, starts, completions, gate conversion, and CTA clicks.', 'P0', 'Open', 'B-007,B-022', 'Dashboard answers performance questions'],
    ['B-043', 'M8', 'AI', 'Generate CRO recommendations', 'Analyze funnel drop-off and recommend copy, gate, or output changes.', 'P1', 'Open', 'B-042', 'Recommendations are specific and testable'],
    ['B-044', 'M8', 'Experiments', 'Support variant generation', 'Generate and store alternate copy or gate strategies.', 'P1', 'Open', 'B-043', 'Variants can be assigned and tracked'],
    ['B-045', 'M8', 'Experiments', 'Track experiment outcomes', 'Measure conversion lift or decline by variant.', 'P1', 'Open', 'B-044,B-042', 'Users can see winner and sample size'],
    ['B-046', 'M9', 'Agency', 'Create multi-client workspace model', 'Allow one operator to manage many brands and client projects.', 'P1', 'Open', 'B-003,B-004', 'Data model supports client isolation'],
    ['B-047', 'M9', 'Agency', 'Add white-label publishing controls', 'Custom domains, brand defaults, and client-facing surfaces.', 'P1', 'Open', 'B-046,B-022', 'White-label pages can be published'],
    ['B-048', 'M9', 'Agency', 'Build client reporting dashboard', 'Summarize usage, leads, and top-performing tools per client.', 'P2', 'Open', 'B-046,B-042', 'Dashboard presents client-level results'],
    ['B-049', 'M9', 'Ops', 'Create approval flows for client delivery', 'Support draft review and publish approval.', 'P2', 'Open', 'B-046,B-024', 'Approvals are tracked'],
    ['B-050', 'M9', 'Docs', 'Finalize v1 implementation handbook', 'Document system contracts, playbooks, QA checklist, and rollout plan.', 'P0', 'Open', 'All prior milestones', 'Engineering handoff is complete']
]

build_brief = {
    'product': product,
    'milestones': milestones,
    'backlog': [
        {
            'id': row[0], 'milestone': row[1], 'domain': row[2], 'title': row[3], 'description': row[4],
            'priority': row[5], 'status': row[6], 'dependencies': row[7], 'acceptance_criteria': row[8]
        } for row in backlog
    ],
    'api_surfaces': [
        {'name': 'POST /api/builder/interpret', 'purpose': 'Convert a prompt into structured intent fields.'},
        {'name': 'POST /api/builder/concepts', 'purpose': 'Return multiple widget concepts for a prompt.'},
        {'name': 'POST /api/specs', 'purpose': 'Create or revise a widget spec.'},
        {'name': 'POST /api/generate', 'purpose': 'Compile a widget spec into preview artifacts.'},
        {'name': 'POST /api/publish', 'purpose': 'Publish hosted and embeddable outputs.'},
        {'name': 'POST /api/brand/import', 'purpose': 'Create brand kit from a company URL.'},
        {'name': 'POST /api/leads/capture', 'purpose': 'Persist lead and response payloads.'},
        {'name': 'GET /api/analytics/widget/:id', 'purpose': 'Return usage and conversion metrics.'},
        {'name': 'POST /api/research/opportunities', 'purpose': 'Create opportunity briefs for widget ideas.'}
    ],
    'entities': [
        'Workspace', 'User', 'BrandProfile', 'AudienceProfile', 'OfferProfile', 'WidgetProject', 'WidgetSpec',
        'WidgetVersion', 'PublishedAsset', 'Lead', 'LeadEvent', 'ConversionEvent', 'OpportunityBrief',
        'Experiment', 'Recommendation', 'ReportArtifact'
    ],
    'routing_rules': {
        'xs': 'Auto-generate with minimal review',
        's': 'Auto-generate with preview QA',
        'm': 'Auto-generate with logic QA and brand review',
        'l': 'Require manual review before publish',
        'xl': 'Require product/engineering review and staged release',
        'xxl': 'Require project plan, integration validation, and human approval'
    },
    'definition_of_done': [
        'Feature exists in working product form',
        'Analytics and error states are instrumented where relevant',
        'Spec or contract changes are documented',
        'Acceptance criteria are demonstrably met',
        'No known blocker remains for the next milestone'
    ]
}

json_path.write_text(json.dumps(build_brief, indent=2))

wb = Workbook()
ws = wb.active
ws.title = 'Overview'

for sheet_name in ['Milestones', 'Backlog', 'API Surface']:
    wb.create_sheet(sheet_name)

thin = Side(style='thin', color=border_color)
border = Border(top=thin, bottom=thin, left=thin, right=thin)
header_font = Font(name='Calibri', bold=True, size=12, color='000000')
body_font = Font(name='Calibri', size=11, color='000000')
muted_font = Font(name='Calibri', size=10, color=text_gray)
link_font = Font(name='Calibri', size=11, color=link_blue, underline='single')
fill_header = PatternFill('solid', fgColor=header_fill)
fill_sub = PatternFill('solid', fgColor=sub_fill)

for wsx in wb.worksheets:
    wsx.sheet_view.showGridLines = True
    wsx.page_margins = PageMargins(left=0.4, right=0.4, top=0.5, bottom=0.5, header=0.2, footer=0.2)
    wsx.freeze_panes = 'B4' if wsx.title == 'Overview' else 'B3'
    wsx.sheet_properties.pageSetUpPr.fitToPage = True
    wsx.page_setup.fitToWidth = 1
    wsx.page_setup.fitToHeight = 0
    wsx.page_setup.orientation = 'landscape'
    wsx.column_dimensions['A'].width = 3

# Overview sheet
ws['B2'] = 'NAITIVE WidgetOS Source of Truth'
ws['B2'].font = Font(name='Calibri', bold=True, size=18)
ws.merge_cells('B2:H2')
ws['B3'] = 'Version v1.0 | Generated 2026-03-09 | Purpose: implementation source of truth for Perplexity Computer'
ws['B3'].font = muted_font
ws.merge_cells('B3:H3')

sections = [
    ('Positioning', product['positioning']),
    ('Core Thesis', ' • '.join(product['thesis'])),
    ('Visual Direction', product['design_standards']['visual_direction']),
    ('V1 Scope', ', '.join(product['v1_scope']['must_have'][:6]) + ', ...'),
]
row = 5
for title, value in sections:
    ws[f'B{row}'] = title
    ws[f'B{row}'].font = header_font
    ws[f'B{row}'].fill = fill_header
    ws[f'B{row}'].border = border
    ws[f'C{row}'] = value
    ws[f'C{row}'].font = body_font
    ws[f'C{row}'].alignment = Alignment(wrap_text=True, vertical='top')
    ws[f'C{row}'].border = border
    ws.merge_cells(start_row=row, start_column=3, end_row=row, end_column=8)
    for c in range(2, 9):
        ws.cell(row=row, column=c).border = border
    row += 2

ws[f'B{row}'] = 'Reference Sites'
ws[f'B{row}'].font = header_font
ws[f'B{row}'].fill = fill_header
for c in range(2, 9):
    ws.cell(row=row, column=c).border = border
row += 1
ws[f'B{row}'] = 'WrapifAI'
ws[f'B{row}'].font = body_font
ws[f'B{row}'].hyperlink = Hyperlink(ref=f'B{row}', target='https://wrapifai.com')
ws[f'B{row}'].style = 'Hyperlink'
ws[f'C{row}'] = product['reference_patterns'][0]['pattern_summary']
ws.merge_cells(start_row=row, start_column=3, end_row=row, end_column=8)
row += 1
ws[f'B{row}'] = 'TryFreeTool'
ws[f'B{row}'].font = body_font
ws[f'B{row}'].hyperlink = Hyperlink(ref=f'B{row}', target='https://tryfreetool.com/')
ws[f'B{row}'].style = 'Hyperlink'
ws[f'C{row}'] = product['reference_patterns'][1]['pattern_summary']
ws.merge_cells(start_row=row, start_column=3, end_row=row, end_column=8)
row += 2

ws[f'B{row}'] = 'Milestone Index'
ws[f'B{row}'].font = header_font
ws[f'B{row}'].fill = fill_header
for c in range(2, 9):
    ws.cell(row=row, column=c).border = border
row += 1
start_milestone_row = row
for m in milestones:
    ws[f'B{row}'] = m['id']
    ws[f'C{row}'] = m['name']
    ws[f'D{row}'] = m['goal']
    ws[f'H{row}'] = 'See Milestones sheet'
    ws[f'H{row}'].hyperlink = Hyperlink(ref=f'H{row}', location="'Milestones'!B2")
    ws[f'H{row}'].font = link_font
    row += 1

for r in ws.iter_rows(min_row=5, max_row=row, min_col=2, max_col=8):
    for cell in r:
        cell.alignment = Alignment(vertical='top', wrap_text=True)
        if cell.value:
            cell.border = border

for col, width in {'B':18, 'C':28, 'D':48, 'E':12, 'F':12, 'G':12, 'H':20}.items():
    ws.column_dimensions[col].width = width
for r in range(2, row + 1):
    ws.row_dimensions[r].height = 24

# Milestones sheet
ms = wb['Milestones']
ms['B2'] = 'Milestones'
ms['B2'].font = Font(name='Calibri', bold=True, size=16)
headers = ['ID', 'Name', 'Goal', 'Exit Criteria']
for idx, h in enumerate(headers, start=2):
    cell = ms.cell(row=4, column=idx, value=h)
    cell.font = header_font
    cell.fill = fill_header
    cell.border = border
    cell.alignment = Alignment(horizontal='center', vertical='center')
for i, m in enumerate(milestones, start=5):
    values = [m['id'], m['name'], m['goal'], m['exit_criteria']]
    for j, v in enumerate(values, start=2):
        cell = ms.cell(row=i, column=j, value=v)
        cell.font = body_font
        cell.border = border
        cell.alignment = Alignment(vertical='top', wrap_text=True)
ms.column_dimensions['B'].width = 10
ms.column_dimensions['C'].width = 24
ms.column_dimensions['D'].width = 52
ms.column_dimensions['E'].width = 52
milestone_table = Table(displayName='MilestonesTable', ref=f'B4:E{4 + len(milestones)}')
mstyle = TableStyleInfo(name='TableStyleMedium2', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
milestone_table.tableStyleInfo = mstyle
ms.add_table(milestone_table)

# Backlog sheet
bs = wb['Backlog']
bs['B2'] = 'Implementation Backlog'
bs['B2'].font = Font(name='Calibri', bold=True, size=16)
backlog_headers = ['Task ID', 'Milestone', 'Domain', 'Title', 'Description', 'Priority', 'Status', 'Dependencies', 'Acceptance Criteria']
for idx, h in enumerate(backlog_headers, start=2):
    cell = bs.cell(row=4, column=idx, value=h)
    cell.font = header_font
    cell.fill = fill_header
    cell.border = border
    cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
for i, task in enumerate(backlog, start=5):
    for j, v in enumerate(task, start=2):
        cell = bs.cell(row=i, column=j, value=v)
        cell.font = body_font
        cell.border = border
        cell.alignment = Alignment(vertical='top', wrap_text=True)
widths = {'B':12, 'C':12, 'D':16, 'E':28, 'F':52, 'G':10, 'H':10, 'I':18, 'J':40}
for col, width in widths.items():
    bs.column_dimensions[col].width = width
for r in range(4, 5 + len(backlog)):
    bs.row_dimensions[r].height = 40
backlog_table = Table(displayName='BacklogTable', ref=f'B4:J{4 + len(backlog)}')
bstyle = TableStyleInfo(name='TableStyleMedium9', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
backlog_table.tableStyleInfo = bstyle
bs.add_table(backlog_table)
bs.auto_filter.ref = f'B4:J{4 + len(backlog)}'

# API sheet
apis = wb['API Surface']
apis['B2'] = 'API Surface'
apis['B2'].font = Font(name='Calibri', bold=True, size=16)
for idx, h in enumerate(['Endpoint', 'Purpose'], start=2):
    cell = apis.cell(row=4, column=idx, value=h)
    cell.font = header_font
    cell.fill = fill_header
    cell.border = border
    cell.alignment = Alignment(horizontal='center')
for i, item in enumerate(build_brief['api_surfaces'], start=5):
    apis.cell(row=i, column=2, value=item['name']).font = body_font
    apis.cell(row=i, column=3, value=item['purpose']).font = body_font
    for c in range(2, 4):
        apis.cell(row=i, column=c).border = border
        apis.cell(row=i, column=c).alignment = Alignment(vertical='top', wrap_text=True)
apis.column_dimensions['B'].width = 32
apis.column_dimensions['C'].width = 70
api_table = Table(displayName='ApiSurfaceTable', ref=f'B4:C{4 + len(build_brief["api_surfaces"])}')
astyle = TableStyleInfo(name='TableStyleMedium4', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
api_table.tableStyleInfo = astyle
apis.add_table(api_table)

wb.save(xlsx_path)
print(f'Wrote {json_path}')
print(f'Wrote {xlsx_path}')
