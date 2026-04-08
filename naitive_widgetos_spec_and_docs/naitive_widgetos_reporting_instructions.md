# NAITIVE WidgetOS Reporting and Publishing Instructions

## Purpose
This package defines the reporting, export, embed, and CRM delivery layer that completes the WidgetOS handoff path from result generation to distribution.

## Core Principles
- Every widget outcome should resolve into a shareable, branded result object and a portable report payload.
- Publish flows must preserve brand fidelity across hosted pages, embeds, and exported artifacts.
- Lead handoff payloads must include enough context for downstream personalization and sales follow-up.
- Embed delivery should be secure, observable, and configurable without forking widget logic.
- Publishing must fail closed when branding, analytics, or compliance requirements are not satisfied.

## Publishing Workflow
1. spec validation passes
2. engine validation passes
3. branding tokens complete
4. analytics bindings present
5. report template selected when gate mode requires downloadable output
6. crm destination resolved when follow-up automation enabled
7. seo metadata present for hosted pages

## Export Rules
- Exports should use the publish-time asset snapshot, not mutable draft config.
- PDF export should include generation timestamp, report title, summary card, recommendations, and CTA footer.
- CSV and JSON exports should exclude PII fields unless explicitly permitted by workspace settings.
- Exports should be access-controlled by signed URLs or authenticated user session.

## Implementation Rules
- Treat report generation as a first-class product path, not a post-processing afterthought.
- Store publish-time snapshots for theme tokens, CTA copy, and CRM mappings.
- Keep export builders pure and deterministic from result payload plus template plus brand snapshot.
- Do not let embed packaging bypass analytics or consent requirements.
- Every published asset should declare which report template and CRM mapping version it uses.
