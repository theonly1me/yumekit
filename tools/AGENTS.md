# Media servers

Each directory contains one independently runnable MCP server. Keep the provider protocol, cost calculation, and missing metadata behavior local.

Gemini and Sand bundle `@yumekit/mp4-metadata` in their tarballs. Other providers follow their own rows in the dependency table.

Test a provider through its MCP interface. Use the free describe operation when checking an installed server.
