# NAITIVE WidgetOS Engine Instructions

## Purpose
This package defines how builder specs become executable widgets through scoring logic, renderer rules, analytics events, result schemas, and validation.

## Core Principles
- The engine must be deterministic where possible and explicit where AI assistance is used.
- Scoring, recommendation, and output generation should be serializable and testable from config.
- Renderer behavior must be governed by a component contract rather than ad hoc UI logic.
- Every important user action and engine transition must emit analytics events.
- Every generated result should pass structural and content validation before publish.

## Engine Responsibilities
1. Evaluate formulas and scorecards.
2. Resolve recommendation rules.
3. Render runtime config into widget UI behavior.
4. Emit analytics events for builder and runtime states.
5. Generate result objects and report payloads.
6. Validate preview and publish readiness.

## Validation Rules
- Every required widget spec section exists
- Every field key is unique within the widget
- Every formula references defined inputs or metrics only
- Every recommendation rule parses successfully
- Capture fields include at least email when gateMode is not none
- Theme tokens include required surface/text/accent values
- Summary card can be derived from current scoring config
- At least one CTA or follow-up action exists when gateMode is enabled

## Engine Build Rules
- Build a pure engine evaluator that can run in tests without UI rendering.
- Keep formula evaluation sandboxed and restricted to the documented DSL operators.
- Renderer components must consume normalized config only, never raw prompt artifacts.
- Analytics emission should be centralized in helpers to avoid payload drift.
- Validation must run both on preview and on publish.
