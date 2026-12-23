# Private gateway

This is the recovered source for the existing forma-private Worker. Its public download link now points to the Cloudflare distribution site. The live Worker has not been modified by this import.

Before deploying this copy, set the Cloudflare secret SLOT_4_PROJECT to the existing fourth-slot project value from the original Worker. The repository version returns 503 for that slot if the value is absent. Keep the current CONFIG and RELAY_TOKEN secrets. Do not rotate these values during a migration.

Use compatibility date 2026-06-01. Retain the existing bindings and data.

| Binding | Resource |
| --- | --- |
| DB | Existing D1 license and usage database |
| FORMA_ASSETS | Private KV namespace with binary runtime-137 and runtime-140 entries |
| HUB | Existing Durable Object namespace for the Hub class |

The SQL file contains the database structure only. Recreating empty tables does not restore activated keys. Keep all license data and session secrets outside source control. The original project relay and its external services remain separate.
