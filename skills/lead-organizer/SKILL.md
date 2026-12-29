---
name: lead-organizer
description: Review a provided CRM lead CSV for duplicate business emails and prepare a clean export.
---
# Lead Organizer prototype

Use only a CSV the user is authorized to process. Ask which columns represent name, business email and company. Trim whitespace and group identical non-empty normalized emails for review. Keep ambiguous matches separate. Preserve original row IDs, list conflicts and report input and output counts. Return a new CSV with spreadsheet formula escaping. Never overwrite the original, contact anyone or call paid services. No CRM writes.
