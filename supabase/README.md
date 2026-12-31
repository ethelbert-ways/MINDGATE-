# Supabase project workflow

The connected Supabase project already has a live schema and three registered migrations. The original SQL source for those migrations is not currently present in this repository.

**Important:** Do not run `supabase db reset`, drop/recreate the project, or assume this repository can provision a fresh database yet.

New schema work must be additive, version-controlled, reviewed and applied through a named migration. Keep live schema changes aligned with their SQL files. Before introducing a clean-install pipeline, recover or formally reconstruct the original baseline and verify it against the live project.

Project-specific identifiers and credentials are intentionally not stored in this file.
