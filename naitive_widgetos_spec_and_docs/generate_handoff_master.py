import json
from pathlib import Path

root = Path('/home/user/workspace')
manifest_path = root / 'naitive_widgetos_handoff_manifest.json'
readme_path = root / 'naitive_widgetos_handoff_readme.md'

layers = [
    {
        'id': 'prd',
        'name': 'PRD and product source of truth',
        'purpose': 'Defines product vision, personas, widget categories, core systems, and milestone roadmap.',
        'artifacts': [
            'naitive_widget_platform_prd.docx',
            'naitive_widget_platform_prd.pdf',
            'naitive_widget_platform_backlog.xlsx',
            'naitive_widget_platform_build_brief.json',
            'naitive_widget_platform_execution_readme.md'
        ]
    },
    {
        'id': 'architecture',
        'name': 'Architecture and milestone layer',
        'purpose': 'Defines repo structure, routes, module boundaries, database entities, APIs, and milestone sequencing.',
        'artifacts': [
            'naitive_widgetos_architecture_guide.docx',
            'naitive_widgetos_architecture_guide.pdf',
            'naitive_widgetos_milestone1_plan.xlsx',
            'naitive_widgetos_architecture_pack.json',
            'naitive_widgetos_build_instructions.md'
        ]
    },
    {
        'id': 'builder',
        'name': 'Builder layer',
        'purpose': 'Defines WidgetSpec schema, prompt interpretation contracts, runtime config schema, preview contract, and starter archetypes.',
        'artifacts': [
            'naitive_widgetos_builder_guide.docx',
            'naitive_widgetos_builder_guide.pdf',
            'naitive_widgetos_builder_archetypes.xlsx',
            'naitive_widgetos_builder_pack.json',
            'naitive_widgetos_builder_instructions.md'
        ]
    },
    {
        'id': 'engine',
        'name': 'Engine layer',
        'purpose': 'Defines scoring DSL, recommendation rules, renderer contracts, analytics taxonomy, result/report schemas, and validation framework.',
        'artifacts': [
            'naitive_widgetos_engine_guide.docx',
            'naitive_widgetos_engine_guide.pdf',
            'naitive_widgetos_engine_reference.xlsx',
            'naitive_widgetos_engine_pack.json',
            'naitive_widgetos_engine_instructions.md'
        ]
    },
    {
        'id': 'reporting',
        'name': 'Reporting and publishing layer',
        'purpose': 'Defines report templates, branding output rules, embed packaging, CRM handoff payloads, export rules, and publish quality gates.',
        'artifacts': [
            'naitive_widgetos_reporting_guide.docx',
            'naitive_widgetos_reporting_guide.pdf',
            'naitive_widgetos_reporting_reference.xlsx',
            'naitive_widgetos_reporting_pack.json',
            'naitive_widgetos_reporting_instructions.md'
        ]
    }
]

generators = [
    'generate_widget_artifacts.py',
    'generate_prd_docx.js',
    'inspect_backlog.py',
    'generate_widgetos_build_layer2.py',
    'generate_layer2_docx.js',
    'inspect_layer2_workbook.py',
    'generate_builder_layer.py',
    'generate_builder_layer_docx.js',
    'inspect_builder_workbook.py',
    'generate_engine_layer.py',
    'generate_engine_layer_docx.js',
    'inspect_engine_workbook.py',
    'generate_reporting_layer.py',
    'generate_reporting_layer_docx.js',
    'inspect_reporting_workbook.py'
]

manifest = {
    'project': {
        'name': 'NAITIVE WidgetOS',
        'owner': 'Chris Skaling / NAITIVE',
        'status': 'handoff-ready source-of-truth package',
        'positioning': 'AI-native widget ecosystem for branded lead-generation tools focused on AI adoption, automation, and AI-enabled business workflows.',
        'visual_direction': {
            'mode': 'dark-mode first',
            'palette': 'black and white minimalism',
            'component_style': 'shadcn-inspired New York minimal',
            'quality_bar': 'premium SaaS polish'
        }
    },
    'implementation_order': [
        'Set up monorepo and shared packages from architecture pack.',
        'Implement schema package and builder contracts from builder pack.',
        'Implement engine evaluator, scoring DSL, validation, and analytics bindings from engine pack.',
        'Implement publishing, report generation, embed delivery, and CRM mappings from reporting pack.',
        'Seed archetypes and regression fixtures, then run milestone-based build plan.',
        'Only after all layers are wired, expand template library and advanced AI research flows.'
    ],
    'must_implement_first': [
        'Workspace, auth, project persistence, and versioning.',
        'WidgetSpec schema and runtime config compiler.',
        'Pure engine evaluator with deterministic test harness.',
        'Hosted page runtime plus embeddable runtime shell.',
        'Lead capture, analytics, and publish snapshots.',
        'Report template binding and CRM handoff payload generation.'
    ],
    'quality_requirements': [
        'No publish without validation across spec, engine, branding, analytics, and reporting checks.',
        'Use publish-time snapshots for theme tokens, CTA copy, report template, and CRM mapping.',
        'Treat archetypes as seeded templates and regression fixtures.',
        'Keep runtime behavior deterministic from structured config rather than prompt text.',
        'Maintain shared vocabulary across hosted pages, reports, emails, embeds, and CRM payloads.'
    ],
    'layers': layers,
    'generator_files': generators,
    'handoff_outputs': [
        'Human-readable DOCX guides for each layer',
        'Machine-readable JSON packs for implementation contracts',
        'XLSX references for structured inspection and planning',
        'Markdown instructions for direct build execution',
        'Master manifest and bundle for implementation handoff'
    ]
}

manifest_path.write_text(json.dumps(manifest, indent=2))

md = "# NAITIVE WidgetOS Final Handoff Readme\n\n"
md += "## Status\n"
md += "This package is the implementation handoff source of truth for NAITIVE WidgetOS. It is intended to move directly into repository setup and code production.\n\n"
md += "## What is included\n"
for layer in layers:
    md += f"- {layer['name']}: {layer['purpose']}\n"
md += "\n## Build order\n"
for i, step in enumerate(manifest['implementation_order'], start=1):
    md += f"{i}. {step}\n"
md += "\n## First-code priorities\n"
for item in manifest['must_implement_first']:
    md += f"- {item}\n"
md += "\n## Quality requirements\n"
for item in manifest['quality_requirements']:
    md += f"- {item}\n"
md += "\n## Bundle contents\n"
md += "- Product PRD and backlog\n"
md += "- Architecture guide and milestone plan\n"
md += "- Builder contracts and starter archetypes\n"
md += "- Engine contracts and validation rules\n"
md += "- Reporting, export, embed, and CRM handoff contracts\n"
md += "- Generator scripts used to create the artifacts\n"
md += "\n## Handoff instruction\n"
md += "Use the JSON packs as implementation contracts, the DOCX guides as human-readable build context, the XLSX files as quick-reference structured views, and the markdown instructions as build-operating notes.\n"
readme_path.write_text(md)

print(f'Wrote {manifest_path}')
print(f'Wrote {readme_path}')
