import json
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.worksheet.page import PageMargins
from openpyxl.worksheet.hyperlink import Hyperlink

root = Path('/home/user/workspace')
json_path = root / 'naitive_widgetos_architecture_pack.json'
xlsx_path = root / 'naitive_widgetos_milestone1_plan.xlsx'
md_path = root / 'naitive_widgetos_build_instructions.md'

architecture = {
    'project': {
        'name': 'NAITIVE WidgetOS',
        'goal': 'AI-native platform for generating branded interactive lead-generation widgets and hosted AI tools focused on AI adoption, automation, and AI-enabled business workflows.',
        'stack': {
            'frontend': ['Next.js App Router', 'TypeScript', 'Tailwind CSS', 'shadcn/ui'],
            'backend': ['Next.js route handlers for MVP', 'Node service modules', 'Postgres', 'Redis'],
            'orm': 'Prisma',
            'validation': 'Zod',
            'async': ['Redis-backed queue', 'Background jobs'],
            'auth': 'Clerk or Auth.js',
            'analytics': ['Event table', 'Server-side event emitter'],
            'storage': ['S3-compatible object storage'],
            'testing': ['Vitest', 'Playwright']
        }
    },
    'repo_structure': [
        {'path': 'apps/web', 'purpose': 'Main product app with builder, library, analytics, workspace shell, and hosted widget pages.'},
        {'path': 'apps/docs', 'purpose': 'Internal product docs and architecture site if needed.'},
        {'path': 'packages/ui', 'purpose': 'Shared UI components, theme tokens, form primitives, charts, cards, and shell elements.'},
        {'path': 'packages/widget-runtime', 'purpose': 'Embeddable widget runtime and rendering engine.'},
        {'path': 'packages/widget-schema', 'purpose': 'Shared types, Zod schemas, and config contracts for widget specs and outputs.'},
        {'path': 'packages/ai', 'purpose': 'Prompt orchestration, structured generation helpers, evaluators, and model routing.'},
        {'path': 'packages/branding', 'purpose': 'Brand extraction, theme normalization, logo helpers, and accessibility-safe token mapping.'},
        {'path': 'packages/analytics', 'purpose': 'Event capture helpers, funnel metrics, and reporting query utilities.'},
        {'path': 'packages/database', 'purpose': 'Prisma schema, migrations, seed data, and DB client wrapper.'},
        {'path': 'packages/integrations', 'purpose': 'Email, webhooks, CRM payload builders, and future third-party connectors.'},
        {'path': 'packages/config', 'purpose': 'ESLint, TypeScript, Tailwind, and shared environment configuration.'},
        {'path': 'scripts', 'purpose': 'Seeding, one-off migrations, codegen, evaluation runs, and dev utilities.'},
        {'path': 'docs/source-of-truth', 'purpose': 'Versioned PRDs, architecture packs, JSON build briefs, and milestone plans.'}
    ],
    'app_routes': [
        {'route': '/app', 'purpose': 'Workspace dashboard and recent projects.'},
        {'route': '/app/builder', 'purpose': 'Natural-language builder surface.'},
        {'route': '/app/projects/[projectId]', 'purpose': 'Project detail, spec editor, preview, and publishing.'},
        {'route': '/app/library', 'purpose': 'Template library and remixing.'},
        {'route': '/app/research', 'purpose': 'SEO opportunity briefs and research dashboard.'},
        {'route': '/app/analytics', 'purpose': 'Funnel and conversion reporting.'},
        {'route': '/w/[publishedSlug]', 'purpose': 'Hosted published widget page.'},
        {'route': '/embed/[publishedSlug]', 'purpose': 'Widget embed runtime host.'},
        {'route': '/api/*', 'purpose': 'Product API surface for builder, publish, leads, analytics, and research.'}
    ],
    'module_boundaries': [
        {'module': 'workspace', 'owns': ['workspace settings', 'memberships', 'project access', 'brand defaults']},
        {'module': 'builder', 'owns': ['prompt intake', 'prompt interpretation', 'concept generation', 'spec revision history']},
        {'module': 'widget-generation', 'owns': ['renderer config', 'logic compilation', 'preview payloads', 'published asset generation']},
        {'module': 'branding', 'owns': ['URL intake', 'logo discovery', 'palette extraction', 'token normalization']},
        {'module': 'lead-capture', 'owns': ['gate config', 'lead submission', 'response payload persistence', 'follow-up routing']},
        {'module': 'analytics', 'owns': ['event schema', 'funnel metrics', 'variant metrics', 'dashboard queries']},
        {'module': 'research', 'owns': ['opportunity briefs', 'query classification', 'keyword strategy', 'build suggestions']},
        {'module': 'publishing', 'owns': ['hosted page generation', 'embed packaging', 'SEO metadata', 'published asset versions']}
    ],
    'database_entities': [
        {'name': 'User', 'key_fields': ['id', 'email', 'name', 'createdAt']},
        {'name': 'Workspace', 'key_fields': ['id', 'name', 'slug', 'ownerUserId', 'createdAt']},
        {'name': 'WorkspaceMember', 'key_fields': ['id', 'workspaceId', 'userId', 'role']},
        {'name': 'BrandProfile', 'key_fields': ['id', 'workspaceId', 'name', 'sourceUrl', 'logoUrl', 'primaryColor', 'themeTokensJson']},
        {'name': 'AudienceProfile', 'key_fields': ['id', 'workspaceId', 'name', 'industry', 'persona', 'traitsJson']},
        {'name': 'OfferProfile', 'key_fields': ['id', 'workspaceId', 'name', 'offerType', 'valuePropsJson']},
        {'name': 'WidgetProject', 'key_fields': ['id', 'workspaceId', 'name', 'status', 'currentSpecVersionId', 'brandProfileId']},
        {'name': 'WidgetConcept', 'key_fields': ['id', 'projectId', 'position', 'title', 'summary', 'rationale', 'selected']},
        {'name': 'WidgetSpecVersion', 'key_fields': ['id', 'projectId', 'versionNumber', 'sourcePrompt', 'specJson', 'assumptionsJson', 'complexityTier']},
        {'name': 'PublishedAsset', 'key_fields': ['id', 'projectId', 'specVersionId', 'slug', 'mode', 'status', 'configJson']},
        {'name': 'Lead', 'key_fields': ['id', 'workspaceId', 'projectId', 'publishedAssetId', 'email', 'name', 'company', 'score']},
        {'name': 'LeadResponse', 'key_fields': ['id', 'leadId', 'responseJson', 'derivedOutputJson']},
        {'name': 'Event', 'key_fields': ['id', 'workspaceId', 'projectId', 'publishedAssetId', 'eventType', 'sessionId', 'payloadJson', 'createdAt']},
        {'name': 'OpportunityBrief', 'key_fields': ['id', 'workspaceId', 'query', 'intent', 'recommendedWidgetType', 'score', 'briefJson']},
        {'name': 'Experiment', 'key_fields': ['id', 'projectId', 'name', 'variantAJson', 'variantBJson', 'status']}
    ],
    'prisma_schema': """
generator client {
  provider = \"prisma-client-js\"
}

datasource db {
  provider = \"postgresql\"
  url      = env(\"DATABASE_URL\")
}

enum WorkspaceRole {
  OWNER
  ADMIN
  EDITOR
  VIEWER
}

enum ProjectStatus {
  DRAFT
  READY_FOR_PREVIEW
  READY_FOR_PUBLISH
  PUBLISHED
  ARCHIVED
}

enum PublishedAssetMode {
  HOSTED_PAGE
  EMBED
}

enum EventType {
  PAGE_VIEW
  WIDGET_START
  STEP_ADVANCE
  GATE_VIEW
  LEAD_SUBMIT
  RESULT_VIEW
  CTA_CLICK
}

model User {
  id          String            @id @default(cuid())
  email       String            @unique
  name        String?
  createdAt   DateTime          @default(now())
  memberships WorkspaceMember[]
  workspaces  Workspace[]       @relation(\"WorkspaceOwner\")
}

model Workspace {
  id            String            @id @default(cuid())
  name          String
  slug          String            @unique
  ownerUserId   String
  createdAt     DateTime          @default(now())
  owner         User              @relation(\"WorkspaceOwner\", fields: [ownerUserId], references: [id])
  members       WorkspaceMember[]
  brandProfiles BrandProfile[]
  audiences     AudienceProfile[]
  offers        OfferProfile[]
  projects      WidgetProject[]
  leads         Lead[]
  events        Event[]
  briefs        OpportunityBrief[]
}

model WorkspaceMember {
  id          String        @id @default(cuid())
  workspaceId String
  userId      String
  role        WorkspaceRole @default(EDITOR)
  workspace   Workspace     @relation(fields: [workspaceId], references: [id])
  user        User          @relation(fields: [userId], references: [id])

  @@unique([workspaceId, userId])
}

model BrandProfile {
  id              String          @id @default(cuid())
  workspaceId     String
  name            String
  sourceUrl       String?
  logoUrl         String?
  primaryColor    String?
  themeTokensJson Json?
  workspace       Workspace       @relation(fields: [workspaceId], references: [id])
  projects        WidgetProject[]
}

model AudienceProfile {
  id          String      @id @default(cuid())
  workspaceId String
  name        String
  industry    String?
  persona     String?
  traitsJson  Json?
  workspace   Workspace   @relation(fields: [workspaceId], references: [id])
}

model OfferProfile {
  id             String      @id @default(cuid())
  workspaceId    String
  name           String
  offerType      String?
  valuePropsJson Json?
  workspace      Workspace   @relation(fields: [workspaceId], references: [id])
}

model WidgetProject {
  id                   String              @id @default(cuid())
  workspaceId          String
  brandProfileId       String?
  name                 String
  status               ProjectStatus       @default(DRAFT)
  currentSpecVersionId String?
  createdAt            DateTime            @default(now())
  updatedAt            DateTime            @updatedAt
  workspace            Workspace           @relation(fields: [workspaceId], references: [id])
  brandProfile         BrandProfile?       @relation(fields: [brandProfileId], references: [id])
  concepts             WidgetConcept[]
  specVersions         WidgetSpecVersion[]
  publishedAssets      PublishedAsset[]
  leads                Lead[]
  events               Event[]
  experiments          Experiment[]
}

model WidgetConcept {
  id        String        @id @default(cuid())
  projectId String
  position  Int
  title     String
  summary   String
  rationale String?
  selected  Boolean       @default(false)
  project   WidgetProject @relation(fields: [projectId], references: [id])
}

model WidgetSpecVersion {
  id               String        @id @default(cuid())
  projectId        String
  versionNumber    Int
  sourcePrompt     String?
  specJson         Json
  assumptionsJson  Json?
  complexityTier   String?
  createdAt        DateTime      @default(now())
  project          WidgetProject @relation(fields: [projectId], references: [id])
  publishedAssets  PublishedAsset[]
}

model PublishedAsset {
  id            String             @id @default(cuid())
  projectId     String
  specVersionId String
  slug          String             @unique
  mode          PublishedAssetMode
  status        String
  configJson    Json
  createdAt     DateTime           @default(now())
  project       WidgetProject      @relation(fields: [projectId], references: [id])
  specVersion   WidgetSpecVersion  @relation(fields: [specVersionId], references: [id])
  leads         Lead[]
  events        Event[]
}

model Lead {
  id               String          @id @default(cuid())
  workspaceId      String
  projectId        String
  publishedAssetId String?
  email            String
  name             String?
  company          String?
  score            Int?
  createdAt        DateTime        @default(now())
  workspace        Workspace       @relation(fields: [workspaceId], references: [id])
  project          WidgetProject   @relation(fields: [projectId], references: [id])
  publishedAsset   PublishedAsset? @relation(fields: [publishedAssetId], references: [id])
  responses        LeadResponse[]
}

model LeadResponse {
  id                String   @id @default(cuid())
  leadId            String
  responseJson      Json
  derivedOutputJson Json?
  createdAt         DateTime @default(now())
  lead              Lead     @relation(fields: [leadId], references: [id])
}

model Event {
  id               String          @id @default(cuid())
  workspaceId      String
  projectId        String?
  publishedAssetId String?
  eventType        EventType
  sessionId        String?
  payloadJson      Json?
  createdAt        DateTime        @default(now())
  workspace        Workspace       @relation(fields: [workspaceId], references: [id])
  project          WidgetProject?  @relation(fields: [projectId], references: [id])
  publishedAsset   PublishedAsset? @relation(fields: [publishedAssetId], references: [id])
}

model OpportunityBrief {
  id                    String    @id @default(cuid())
  workspaceId           String
  query                 String
  intent                String?
  recommendedWidgetType String?
  score                 Float?
  briefJson             Json
  createdAt             DateTime  @default(now())
  workspace             Workspace @relation(fields: [workspaceId], references: [id])
}

model Experiment {
  id           String        @id @default(cuid())
  projectId    String
  name         String
  variantAJson Json
  variantBJson Json
  status       String
  createdAt    DateTime      @default(now())
  project      WidgetProject @relation(fields: [projectId], references: [id])
}
""",
    'api_contracts': [
        {
            'endpoint': 'POST /api/builder/interpret',
            'request': {
                'workspaceId': 'string',
                'prompt': 'string',
                'industry': 'string?',
                'audience': 'string?',
                'offerContext': 'string?'
            },
            'response': {
                'intentSummary': 'string',
                'suggestedWidgetTypes': ['string'],
                'assumptions': ['string'],
                'normalizedContext': 'object'
            }
        },
        {
            'endpoint': 'POST /api/builder/concepts',
            'request': {
                'workspaceId': 'string',
                'prompt': 'string',
                'normalizedContext': 'object'
            },
            'response': {
                'projectId': 'string',
                'concepts': [
                    {
                        'id': 'string',
                        'title': 'string',
                        'summary': 'string',
                        'widgetType': 'string',
                        'rationale': 'string',
                        'complexityTier': 'string'
                    }
                ]
            }
        },
        {
            'endpoint': 'POST /api/specs',
            'request': {
                'projectId': 'string',
                'conceptId': 'string',
                'edits': 'object?'
            },
            'response': {
                'specVersionId': 'string',
                'versionNumber': 'number',
                'spec': 'object',
                'assumptions': ['string'],
                'complexity': {
                    'tier': 'string',
                    'scores': 'object'
                }
            }
        },
        {
            'endpoint': 'POST /api/generate/preview',
            'request': {
                'projectId': 'string',
                'specVersionId': 'string'
            },
            'response': {
                'previewUrl': 'string',
                'runtimeConfig': 'object',
                'validation': 'object'
            }
        },
        {
            'endpoint': 'POST /api/publish',
            'request': {
                'projectId': 'string',
                'specVersionId': 'string',
                'modes': ['HOSTED_PAGE', 'EMBED']
            },
            'response': {
                'publishedAssets': [
                    {
                        'id': 'string',
                        'slug': 'string',
                        'mode': 'string',
                        'url': 'string'
                    }
                ]
            }
        },
        {
            'endpoint': 'POST /api/brand/import',
            'request': {
                'workspaceId': 'string',
                'sourceUrl': 'string'
            },
            'response': {
                'brandProfileId': 'string',
                'name': 'string',
                'logoUrl': 'string?',
                'palette': ['string'],
                'themeTokens': 'object',
                'warnings': ['string']
            }
        },
        {
            'endpoint': 'POST /api/leads/capture',
            'request': {
                'publishedAssetId': 'string',
                'sessionId': 'string',
                'lead': {
                    'email': 'string',
                    'name': 'string?',
                    'company': 'string?'
                },
                'responses': 'object',
                'derivedOutput': 'object?'
            },
            'response': {
                'leadId': 'string',
                'score': 'number?',
                'nextAction': 'string'
            }
        },
        {
            'endpoint': 'POST /api/events',
            'request': {
                'workspaceId': 'string',
                'projectId': 'string?',
                'publishedAssetId': 'string?',
                'eventType': 'string',
                'sessionId': 'string?',
                'payload': 'object?'
            },
            'response': {
                'ok': 'boolean'
            }
        },
        {
            'endpoint': 'GET /api/analytics/projects/:projectId',
            'request': {
                'range': '7d|30d|90d'
            },
            'response': {
                'views': 'number',
                'starts': 'number',
                'leadSubmits': 'number',
                'resultsViewed': 'number',
                'ctaClicks': 'number',
                'conversionRates': 'object'
            }
        },
        {
            'endpoint': 'POST /api/research/opportunities',
            'request': {
                'workspaceId': 'string',
                'topic': 'string',
                'industry': 'string?',
                'offerType': 'string?'
            },
            'response': {
                'briefs': [
                    {
                        'id': 'string',
                        'query': 'string',
                        'intent': 'string',
                        'recommendedWidgetType': 'string',
                        'score': 'number',
                        'summary': 'string'
                    }
                ]
            }
        }
    ],
    'milestone1_plan': [
        {'order': 1, 'task': 'Initialize monorepo and workspace packages', 'output': 'apps/web, packages/ui, packages/widget-schema, packages/database, packages/config, scripts'},
        {'order': 2, 'task': 'Install core dependencies and shared tooling', 'output': 'Next.js, Tailwind, shadcn/ui, Prisma, Zod, ESLint, Prettier, Vitest'},
        {'order': 3, 'task': 'Create environment configuration system', 'output': '.env.example, runtime env validator, deployment variable checklist'},
        {'order': 4, 'task': 'Implement auth scaffold and protected app shell', 'output': 'login flow, app layout, workspace gate'},
        {'order': 5, 'task': 'Create Prisma schema and initial migration', 'output': 'all core tables for users, workspaces, brands, projects, specs, published assets, leads, events'},
        {'order': 6, 'task': 'Generate Prisma client and seed script', 'output': 'seeded demo workspace, demo project, demo brand'},
        {'order': 7, 'task': 'Build design token system and dark-mode theme', 'output': 'global tokens, typography scale, shell cards, buttons, form inputs'},
        {'order': 8, 'task': 'Build workspace dashboard shell', 'output': 'left nav, project list, header command bar, empty states'},
        {'order': 9, 'task': 'Create project creation flow', 'output': 'new project modal/page tied to workspace and default status'},
        {'order': 10, 'task': 'Implement event ingestion endpoint', 'output': 'POST /api/events, DB persistence, typed event helpers'},
        {'order': 11, 'task': 'Add local analytics query helpers', 'output': 'basic counts for views, starts, and submits'},
        {'order': 12, 'task': 'Write smoke tests and Playwright app-shell tests', 'output': 'working CI gate for milestone 1'},
        {'order': 13, 'task': 'Document milestone outputs and known gaps', 'output': 'milestone completion note in docs/source-of-truth'}
    ],
    'autonomous_build_instructions': [
        'Treat the PRD, architecture pack JSON, and milestone workbook as the authoritative build contract.',
        'Implement Milestone 1 fully before starting builder AI flows.',
        'Do not invent extra systems outside the documented module boundaries unless required to satisfy an acceptance criterion.',
        'Prefer thin vertical slices that are demoable end to end.',
        'Use strongly typed schemas for every request, response, widget config, and persisted JSON field.',
        'Every route and service must fail clearly with typed errors and user-safe messages.',
        'Every persisted entity should have create, list, get, and update paths defined before dependent flows are built.',
        'Instrument events from the start so later optimization layers have usable data.',
        'Keep the default visual direction dark, minimal, and premium; avoid ornamental styling.',
        'After each completed task, update milestone notes with status, files touched, and follow-on risks.'
    ]
}

json_path.write_text(json.dumps(architecture, indent=2))

md_content = f"""# NAITIVE WidgetOS Build Instructions

## Purpose
This document gives direct implementation instructions for autonomous execution of NAITIVE WidgetOS build layer 2.

## Source of Truth
Use these artifacts together:
- `naitive_widget_platform_prd.docx`
- `naitive_widget_platform_backlog.xlsx`
- `naitive_widget_platform_build_brief.json`
- `naitive_widgetos_architecture_pack.json`
- `naitive_widgetos_milestone1_plan.xlsx`

## Repo Structure
"""
for item in architecture['repo_structure']:
    md_content += f"- `{item['path']}` — {item['purpose']}\n"
md_content += "\n## Core Build Rules\n"
for item in architecture['autonomous_build_instructions']:
    md_content += f"- {item}\n"
md_content += "\n## Milestone 1 Ordered Plan\n"
for step in architecture['milestone1_plan']:
    md_content += f"{step['order']}. {step['task']}\n   - Output: {step['output']}\n"
md_content += "\n## Initial API Endpoints\n"
for api in architecture['api_contracts']:
    md_content += f"- `{api['endpoint']}`\n"
md_content += "\n## Initial Definition of Done\n- Protected app shell works\n- Core schema is migrated\n- Demo workspace loads\n- Event ingestion works\n- Milestone 1 smoke tests pass\n"
md_path.write_text(md_content)

wb = Workbook()
ws = wb.active
ws.title = 'Milestone 1 Plan'
wb.create_sheet('Repo Structure')
wb.create_sheet('API Contracts')

thin = Side(style='thin', color='D0D0D0')
border = Border(top=thin, bottom=thin, left=thin, right=thin)
fill_header = PatternFill('solid', fgColor='EDEDED')
header_font = Font(name='Calibri', bold=True, size=12)
body_font = Font(name='Calibri', size=11)
muted_font = Font(name='Calibri', size=10, color='555555')

for sh in wb.worksheets:
    sh.column_dimensions['A'].width = 3
    sh.sheet_properties.pageSetUpPr.fitToPage = True
    sh.page_setup.fitToWidth = 1
    sh.page_setup.fitToHeight = 0
    sh.page_setup.orientation = 'landscape'
    sh.page_margins = PageMargins(left=0.4, right=0.4, top=0.5, bottom=0.5, header=0.2, footer=0.2)

ws['B2'] = 'NAITIVE WidgetOS Milestone 1 Plan'
ws['B2'].font = Font(name='Calibri', bold=True, size=16)
ws['B3'] = 'Foundation implementation sequence for autonomous execution'
ws['B3'].font = muted_font
headers = ['Order', 'Task', 'Output']
for idx, h in enumerate(headers, start=2):
    c = ws.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center', vertical='center')
for i, step in enumerate(architecture['milestone1_plan'], start=6):
    vals = [step['order'], step['task'], step['output']]
    for j, v in enumerate(vals, start=2):
        c = ws.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
ws.column_dimensions['B'].width = 10
ws.column_dimensions['C'].width = 42
ws.column_dimensions['D'].width = 60
plan_table = Table(displayName='MilestoneOnePlanTable', ref=f'B5:D{5 + len(architecture["milestone1_plan"])}')
plan_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium9', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
ws.add_table(plan_table)

rs = wb['Repo Structure']
rs['B2'] = 'Repo Structure'
rs['B2'].font = Font(name='Calibri', bold=True, size=16)
for idx, h in enumerate(['Path', 'Purpose'], start=2):
    c = rs.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center')
for i, item in enumerate(architecture['repo_structure'], start=6):
    rs.cell(row=i, column=2, value=item['path']).font = body_font
    rs.cell(row=i, column=3, value=item['purpose']).font = body_font
    for col in (2, 3):
        rs.cell(row=i, column=col).border = border
        rs.cell(row=i, column=col).alignment = Alignment(vertical='top', wrap_text=True)
rs.column_dimensions['B'].width = 28
rs.column_dimensions['C'].width = 72
repo_table = Table(displayName='RepoStructureTable', ref=f'B5:C{5 + len(architecture["repo_structure"])}')
repo_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium4', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
rs.add_table(repo_table)

apis = wb['API Contracts']
apis['B2'] = 'API Contracts'
apis['B2'].font = Font(name='Calibri', bold=True, size=16)
for idx, h in enumerate(['Endpoint', 'Request Keys', 'Response Keys'], start=2):
    c = apis.cell(row=5, column=idx, value=h)
    c.font = header_font
    c.fill = fill_header
    c.border = border
    c.alignment = Alignment(horizontal='center')
for i, api in enumerate(architecture['api_contracts'], start=6):
    req_keys = ', '.join(api['request'].keys())
    resp_keys = ', '.join(api['response'].keys())
    vals = [api['endpoint'], req_keys, resp_keys]
    for j, v in enumerate(vals, start=2):
        c = apis.cell(row=i, column=j, value=v)
        c.font = body_font
        c.border = border
        c.alignment = Alignment(vertical='top', wrap_text=True)
apis.column_dimensions['B'].width = 34
apis.column_dimensions['C'].width = 34
apis.column_dimensions['D'].width = 34
api_table = Table(displayName='LayerTwoApiContractsTable', ref=f'B5:D{5 + len(architecture["api_contracts"])}')
api_table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium2', showFirstColumn=False, showLastColumn=False, showRowStripes=True, showColumnStripes=False)
apis.add_table(api_table)

wb.save(xlsx_path)
print(f'Wrote {json_path}')
print(f'Wrote {md_path}')
print(f'Wrote {xlsx_path}')
