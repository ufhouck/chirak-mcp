# Chirak MCP Server (`chirak-mcp` v2.2.0)

[![Smithery](https://img.shields.io/badge/Smithery-ufhouck%2Fchirak-blue)](https://smithery.ai/servers/ufhouck/chirak)
[![npm version](https://img.shields.io/npm/v/chirak-mcp.svg)](https://www.npmjs.com/package/chirak-mcp)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-io.github.ufhouck%2Fchirak--mcp-purple)](https://registry.modelcontextprotocol.io)
[![Glama](https://img.shields.io/badge/Glama-Chirak-emerald)](https://glama.ai/mcp/servers)

Official Model Context Protocol (MCP) server connecting AI clients (Claude Desktop, Claude Code, Cursor, Windsurf, Cline) to the **Chirak v2.2 Sales, Inventory, Variants, Credit Ledger, Expenses, Purchase Orders & Online Storefront 2.0** ecosystem.

## Overview

`chirak-mcp` v2.2.0 provides **73 structured MCP tools** across 11 business domains with real-time (`<100ms`) bidirectional cloud synchronization across iPhone, iPad, Chirak Web (`https://chirak.app/web/`), and Online Storefront (`https://chirak.app/sites/:slug`).

## Prerequisites

- Node.js 18.0.0 or higher
- A Chirak API key (`chk_live_...`, generated inside Chirak iOS/iPadOS or Web under **More > Integrations & AI**)

## Installation and Configuration

### Smithery (Automatic Installation)

```bash
npx -y smithery mcp add ufhouck/chirak
```

### Claude Desktop (`claude_desktop_config.json`)

- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "chirak": {
      "command": "npx",
      "args": ["-y", "chirak-mcp"],
      "env": {
        "CHIRAK_API_KEY": "chk_live_YOUR_API_KEY_HERE"
      }
    }
  }
}
```

### Cursor, Windsurf & Claude Code

- **Command:** `npx`
- **Arguments:** `-y chirak-mcp`
- **Environment Variables:** `CHIRAK_API_KEY=chk_live_YOUR_API_KEY_HERE`

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `CHIRAK_API_KEY` | Yes | Authentication key for Chirak Cloud API (`chk_live_...`). |
| `CHIRAK_API_BASE_URL` | No | Target API endpoint (default: `https://chirak.app/api/v1`). |

## Tools Reference (73 Tools across 11 Domains)

### 1. Help & Store Overview
- `get_chirak_help` / `help`: Complete operational guide, live today metrics (revenue, net profit, orders, low-stock count, pending storefront leads), and recommended AI workflows.

### 2. Inventory, Bulk Import & Product Photos
- `get_inventory`: List inventory products with category, low-stock, active/archived filters, and pagination up to 500 items.
- `search_product`: Search products by name, description, SKU, barcode, category, or shelf location.
- `get_product`: Fetch a single product by UUID, barcode, or SKU.
- `add_product`: Create a product with pricing, cost, stock, SKU, barcode, shelf location, and optional product photo (`imageFilePath`, `sourceImageUrl`, or `imageBase64`).
- `bulk_upsert_products`: Batch add or update up to 100 products in one call (ideal for AI supplier invoice parsing).
- `update_product`: Update product price, cost, stock, name, description, SKU, barcode, unit, location, currency, or archive status.
- `adjust_stock`: Atomically adjust physical stock (`+/-`) with canonical `StockMovement` reason (`stock_in`, `sale`, `adjustment`, `count`, `return`, `damage`, `transfer_in`, `transfer_out`).
- `upload_product_image`: Upload or replace a product photo from a local `filePath`, remote `imageUrl`, or `imageBase64` preserving original aspect ratio (`max 1200px`).
- `delete_product_image`: Delete a product photo from Firebase Storage and clear image fields across all devices.
- `delete_product`: Permanently delete a product and its Storage photo.
- `generate_product_barcode`: Generate and save an internal GS1 prefix-200 EAN-13 barcode (Modulo-10 verified) for an unbarcoded product.

### 3. Stock Movements & Physical Stock Counts
- `list_stock_movements`: Query stock movement audit trail filtered by `productId` or movement `type`.
- `list_stock_counts` / `get_stock_count`: Inspect physical inventory audit sessions and item-level discrepancies.
- `create_stock_count`: Start a physical stock count session (or apply discrepancies immediately in one step).
- `update_stock_count`: Update counted quantities or complete an audit session to adjust live inventory.
- `delete_stock_count`: Delete a stock count session.

### 4. Multi-Channel Sales & Orders
- `list_sales` / `get_sale`: Query orders by channel (`store`, `whatsapp`, `instagram`, `messenger`, `phone`, `website`), payment/fulfillment/document status, customer, date range, or order number (`ORD-...`).
- `record_sale`: Record a sale with unit price overrides, per-item/order `%` or fixed discounts, manual total price override, customer linking, and atomic stock deduction.
- `update_sale`: Update order payment/fulfillment/document statuses, discounts, totals, items, or notes.
- `cancel_sale`: Cancel an order and automatically restock deducted items.
- `delete_sale`: Delete an order record with optional stock restoration.
- `create_live_receipt_link` / `revoke_live_receipt_link`: Generate or revoke a privacy-safe (`noindex`) live digital order & shipment tracking share link (`https://chirak.app/r/:token`).

### 5. Customer Directory (Mini-CRM)
- `list_customers` / `get_customer`: Search customer profiles with dynamically computed `totalSpent`, `orderCount`, and `lastOrderAt`.
- `add_customer` / `update_customer` / `delete_customer`: Create, update, archive, or delete customer records.

### 6. Shipment Tracking & Custom Carriers
- `list_shipments` / `get_shipment`: Track shipments by status (`preparing`, `shipped`, `in_transit`, `delivered`), carrier, tracking code, or order number.
- `create_shipment` / `update_shipment` / `delete_shipment`: Create and update shipments while automatically syncing linked order `fulfillmentStatus`.
- `get_carriers` / `update_carriers`: Read and manage custom shipping carriers.

### 7. Billing Documents (8 Document Types)
- `list_documents` / `get_document`: Query receipts, standard invoices, tax invoices, commercial invoices, e-invoices, proforma quotes, and credit notes.
- `create_document` / `update_document` / `delete_document`: Issue and manage billing documents with automatic VAT breakdown and linked order completion.
- `export_document_text`: Render formatted ASCII thermal receipt / invoice layout.

### 8. Financial & Inventory Analytics
- `get_sales_report`: Multi-currency gross revenue, VAT/tax (excluding proformas), net revenue, COGS cost, net profit, average order value, top products, channel breakdown, inventory cost/retail valuation, and critical stock alerts across `today`, `this_week`, `this_month`, `all_time`, or custom date ranges.

### 9. Business Profile & Online Storefront 2.0
- `get_business_profile` / `update_business_profile`: Read and update store name, active currency (23 currencies), tax ID/office, bank IBAN/SWIFT, and invoice footer.
- `upload_business_logo` / `delete_business_logo`: Upload or remove the business logo (`max 512px`).
- `get_storefront` / `update_storefront`: Inspect and update Storefront 2.0 settings, themes, color palettes, contact/privacy rules, catalog product selections, featured items, and `'show'` vs `'ask'` price modes.
- `publish_storefront`: Publish Storefront 2.0 live to `https://chirak.app/sites/:slug` with WebP optimization and zero-leakage security filtering.
- `toggle_storefront_status`: Switch live storefront between `active`, `maintenance`, and `paused`.
- `change_storefront_slug`: Change storefront URL slug with 90-day HTTP 301 redirect protection.
- `rollback_storefront`: Revert live storefront to a previous published version.
- `list_storefront_leads` / `update_storefront_lead` / `delete_storefront_lead`: Manage incoming single-product and multi-item cart inquiries.
- `convert_storefront_lead_to_sale`: Convert a single or multi-item cart inquiry into a Sale order in one atomic step.

### 10. Customer Credit Ledger (Veresiye / Cari Hesap)
- `get_customer_ledger`: Retrieve total billed, total paid, open receivable balance, unpaid/partial orders, and payment history.
- `list_customer_payments` / `record_customer_payment` / `delete_customer_payment`: List, record, or delete customer balance collections and installment payments.

### 11. Operating Expenses, Supplier Purchase Orders & Velocity Forecast
- `list_expenses` / `add_expense` / `delete_expense`: Track business operating expenses (rent, inventory purchase, shipping, marketing, utilities, tax) for true Net Cash Profit reporting.
- `list_purchase_orders` / `create_purchase_order` / `generate_low_stock_purchase_order` / `update_purchase_order` / `delete_purchase_order`: Manage supplier Purchase Orders, auto-draft POs from low-stock items, and auto-receive stock into inventory when marked `received`.
- `get_inventory_velocity_report`: Compute 30-day sales velocity, 14-day depleting-soon stockout forecast, and 45+ day dead-stock locked capital.

## Security & Privacy

- All API communications run over TLS 1.3 (HTTPS).
- API keys (`chk_live_...`) are verified server-side via SHA-256 hashes and are never stored in plaintext.
- Multi-tenant database partitions are strictly isolated per store.
- Privacy Policy: [https://chirak.app/privacy](https://chirak.app/privacy)

## License

MIT License. See [LICENSE](LICENSE) for details.
