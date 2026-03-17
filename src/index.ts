import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const components = JSON.parse(
  readFileSync(join(__dirname, "../src/data/components.json"), "utf-8")
);

const server = new McpServer({
  name: "design-system-mcp",
  version: "2.0.0",
});

// Tool 1: Get component by exact name
server.tool(
  "get_component",
  "Returns design system component info by exact name",
  {
    name: z.string().describe("The component name e.g. 'FareCard' or 'PassengerForm'"),
  },
  async ({ name }) => {
    const component = components.find(
      (c: any) => c.name.toLowerCase() === name.toLowerCase()
    );

    if (!component) {
      return {
        content: [{ type: "text", text: `Component "${name}" not found. Available components: ${components.map((c: any) => c.name).join(", ")}` }],
      };
    }

    return {
      content: [{ type: "text", text: JSON.stringify(component, null, 2) }],
    };
  }
);

// Tool 2: Find component by use case description
server.tool(
  "find_component_for_use_case",
  "Finds the most relevant design system component based on a use case description",
  {
    description: z.string().describe("A description of what you need e.g. 'show a list of fare options for comparison'"),
  },
  async ({ description }) => {
    const keywords = description.toLowerCase().split(/\s+/);

    const scored = components.map((c: any) => {
      const searchText = `${c.name} ${c.description} ${c.usage} ${c.category}`.toLowerCase();
      const score = keywords.filter((k: string) => searchText.includes(k)).length;
      return { component: c, score };
    });

    const top = scored
      .filter((s: any) => s.score > 0)
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 3)
      .map((s: any) => s.component);

    if (top.length === 0) {
      return {
        content: [{ type: "text", text: "No matching components found for that use case." }],
      };
    }

    return {
      content: [{ type: "text", text: JSON.stringify(top, null, 2) }],
    };
  }
);

// Tool 3: List all components by category
server.tool(
  "list_components_by_category",
  "Lists all available components optionally filtered by category",
  {
    category: z.string().optional().describe("Category to filter by e.g. 'Fare display & selection'"),
  },
  async ({ category }) => {
    const filtered = category
      ? components.filter((c: any) =>
          c.category.toLowerCase().includes(category.toLowerCase())
        )
      : components;

    const summary = filtered.map((c: any) => ({
      name: c.name,
      category: c.category,
      description: c.description,
    }));

    return {
      content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Design system MCP server v2.0 running");
}

main();