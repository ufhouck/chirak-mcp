#!/usr/bin/env node
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import { TOOLS } from "./tools.js";
import { handleV22Tool } from "./v22Tools.js";

const API_KEY = process.env.CHIRAK_API_KEY;
const API_BASE_URL = (process.env.CHIRAK_API_BASE_URL || "https://chirak.app/api/v1").replace(/\/$/, "");

// Runtime API key validation is handled in apiRequest to allow introspection (tools/list, prompts/list) without prior config
async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const currentKey = process.env.CHIRAK_API_KEY || API_KEY;
  if (!currentKey) {
    throw new Error(
      "CHIRAK_API_KEY is not configured. Please supply your Chirak API key (starting with chk_live_) via environment variables or client settings."
    );
  }
  const currentBaseUrl = (process.env.CHIRAK_API_BASE_URL || API_BASE_URL).replace(/\/$/, "");
  const url = `${currentBaseUrl}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
  const headers: Record<string, string> = {
    "X-API-Key": currentKey,
    "Authorization": `ApiKey ${currentKey}`,
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {})
  };

  const response = await fetch(url, { ...options, headers });
  const text = await response.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch (_) {
    data = { message: text };
  }

  if (!response.ok) {
    const errorMsg = data.message || data.error || `HTTP ${response.status} error`;
    throw new Error(`Chirak API Error: ${errorMsg}`);
  }

  return data;
}

function readLocalFileAsBase64(rawPath: string): string {
  const expanded = rawPath.startsWith("~/")
    ? path.join(os.homedir(), rawPath.slice(2))
    : rawPath;
  const resolved = path.resolve(expanded);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Local image file not found: '${resolved}'`);
  }
  const stats = fs.statSync(resolved);
  if (!stats.isFile()) {
    throw new Error(`Path is not a file: '${resolved}'`);
  }
  if (stats.size > 12 * 1024 * 1024) {
    throw new Error(`Image file exceeds 12MB limit (${(stats.size / (1024 * 1024)).toFixed(1)}MB).`);
  }
  return fs.readFileSync(resolved).toString("base64");
}

function jsonResponse(result: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2)
      }
    ]
  };
}

const PROMPTS = [
  {
    name: "daily_store_briefing",
    description: "Retrieve today's revenue, net profit, total orders, low-stock alerts, and new online storefront leads.",
    arguments: []
  },
  {
    name: "storefront_leads_triage",
    description: "Review new incoming Storefront 2.0 single & multi-item cart inquiries and prepare them for order conversion.",
    arguments: []
  },
  {
    name: "inventory_restock_audit",
    description: "Inspect critical low-stock and out-of-stock products with cost valuation for supplier restocking.",
    arguments: []
  }
];

// Initialize Server
const server = new Server(
  {
    name: "chirak-mcp-server",
    version: "2.2.0"
  },
  {
    capabilities: {
      tools: {},
      prompts: {}
    }
  }
);

// Register List Tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Register Prompts
server.setRequestHandler(ListPromptsRequestSchema, async () => {
  return { prompts: PROMPTS };
});

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name } = request.params;
  if (name === "storefront_leads_triage") {
    return {
      description: "Triage incoming Storefront 2.0 inquiries and cart leads.",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: "Check our Chirak Storefront status and list all 'new' storefront leads (including multi-item cart requests). Summarize customer contact info, requested items, and ask which leads I want to convert into sales."
          }
        }
      ]
    };
  }
  if (name === "inventory_restock_audit") {
    return {
      description: "Audit critical low-stock items and calculate restock costs.",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: "Fetch all low-stock products from Chirak inventory, list current stock vs minimumStock and costPrice, and calculate the estimated budget needed to restock each item above threshold."
          }
        }
      ]
    };
  }
  return {
    description: "Daily Chirak store briefing.",
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: "Provide a concise daily store briefing for Chirak. Query today's sales report (revenue, net profit, orders, top products, critical stock warnings, and new storefront leads)."
        }
      }
    ]
  };
});

// Register Call Tool Handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const toolArgs: Record<string, any> = (args as Record<string, any>) || {};

  try {
    switch (name) {
      // ----------------------------------------------------------------------
      // 1. HELP & OVERVIEW
      // ----------------------------------------------------------------------
      case "get_chirak_help":
      case "help": {
        let activeSummary: any = null;
        try {
          activeSummary = await apiRequest("/reports/summary?period=today");
        } catch (_) {}

        const mascotBanner = [
          "      (\\_/)",
          "      (•.•)",
          "     / >   CHIRAK v2.2",
          "    o(\")(\")"
        ].join("\n");

        const helpGuide = {
          mascot: mascotBanner,
          service: "Chirak MCP & Cloud REST Engine v2.2",
          description:
            "Full-spectrum AI Assistant & Automation Bridge for Chirak iOS, iPadOS, Web, and Online Storefront 2.0.",
          bidirectionalSync:
            "Every read/write action syncs in real time (<100ms) across iPhone, iPad, Chirak Web, and Online Storefront.",
          activeStoreContext: activeSummary
            ? {
                currency: activeSummary.currency,
                todayRevenue: activeSummary.metrics?.totalRevenue,
                todayNetProfit: activeSummary.metrics?.profit,
                todayOrders: activeSummary.metrics?.orderCount,
                lowStockCount: activeSummary.metrics?.lowStockCount || 0,
                newStorefrontLeads: activeSummary.metrics?.newStorefrontLeadsCount || 0
              }
            : "Store connected",
          capabilitiesByDomain: {
            productsAndPhotos: [
              "get_inventory",
              "search_product",
              "get_product",
              "add_product",
              "bulk_upsert_products",
              "update_product",
              "adjust_stock",
              "upload_product_image",
              "delete_product_image",
              "delete_product"
            ],
            stockAuditsAndMovements: [
              "list_stock_movements",
              "list_stock_counts",
              "get_stock_count",
              "create_stock_count",
              "update_stock_count",
              "delete_stock_count"
            ],
            salesAndOrders: [
              "list_sales",
              "get_sale",
              "record_sale",
              "update_sale",
              "cancel_sale",
              "delete_sale"
            ],
            customers: [
              "list_customers",
              "get_customer",
              "add_customer",
              "update_customer",
              "delete_customer"
            ],
            shipmentsAndCarriers: [
              "list_shipments",
              "get_shipment",
              "create_shipment",
              "update_shipment",
              "delete_shipment",
              "get_carriers",
              "update_carriers"
            ],
            documentsAndInvoices: [
              "list_documents",
              "get_document",
              "create_document",
              "update_document",
              "delete_document",
              "export_document_text"
            ],
            analyticsReports: ["get_sales_report", "get_inventory_velocity_report"],
            financeLedgerAndPO: [
              "get_customer_ledger",
              "list_customer_payments",
              "record_customer_payment",
              "delete_customer_payment",
              "list_expenses",
              "add_expense",
              "delete_expense",
              "list_purchase_orders",
              "create_purchase_order",
              "generate_low_stock_purchase_order",
              "update_purchase_order",
              "generate_product_barcode",
              "create_live_receipt_link",
              "revoke_live_receipt_link"
            ],
            businessProfileAndLogo: [
              "get_business_profile",
              "update_business_profile",
              "upload_business_logo",
              "delete_business_logo"
            ],
            storefront2AndCartLeads: [
              "get_storefront",
              "update_storefront",
              "publish_storefront",
              "toggle_storefront_status",
              "change_storefront_slug",
              "rollback_storefront",
              "list_storefront_leads",
              "update_storefront_lead",
              "convert_storefront_lead_to_sale",
              "delete_storefront_lead"
            ]
          },
          recommendedAIPrompts: [
            "Bugün ne kadar ciro ve net kâr yaptık, vitrinden bekleyen yeni sepet talebi var mı?",
            "Masaüstündeki urun-foto.jpg görselini Ethiopia Yirgacheffe ürününe yükle ve vitrini yeniden yayınla",
            "Toptancı faturasındaki 12 ürünü tek seferde toplu olarak stoğa işle",
            "Vitrinden gelen son sepet talebini tek adımda satışa dönüştür ve DHL kargo takibi oluştur",
            "Bu ayın net kâr, KDV ve en çok satan 10 ürün raporunu çıkar"
          ]
        };

        return {
          content: [
            {
              type: "text",
              text: `${mascotBanner}\n\n${JSON.stringify(helpGuide, null, 2)}`
            }
          ]
        };
      }

      // ----------------------------------------------------------------------
      // 2. PRODUCTS & PRODUCT PHOTOS
      // ----------------------------------------------------------------------
      case "get_inventory": {
        const qp = new URLSearchParams();
        if (toolArgs.category) qp.set("category", String(toolArgs.category));
        if (toolArgs.low_stock_only) qp.set("lowStockOnly", "true");
        if (toolArgs.active_only) qp.set("activeOnly", "true");
        if (toolArgs.include_archived) qp.set("includeArchived", "true");
        if (toolArgs.limit !== undefined) qp.set("limit", String(toolArgs.limit));
        if (toolArgs.offset !== undefined) qp.set("offset", String(toolArgs.offset));
        return jsonResponse(await apiRequest(`/products?${qp.toString()}`));
      }

      case "search_product": {
        const qp = new URLSearchParams();
        qp.set("search", String(toolArgs.query || ""));
        if (toolArgs.limit !== undefined) qp.set("limit", String(toolArgs.limit));
        return jsonResponse(await apiRequest(`/products?${qp.toString()}`));
      }

      case "get_product": {
        if (!toolArgs.id) throw new Error("Product 'id' (UUID, barcode, or SKU) is required.");
        return jsonResponse(await apiRequest(`/products/${encodeURIComponent(String(toolArgs.id))}`));
      }

      case "add_product": {
        const payload = { ...toolArgs };
        if (payload.imageFilePath) {
          payload.imageBase64 = readLocalFileAsBase64(String(payload.imageFilePath));
          delete payload.imageFilePath;
        }
        return jsonResponse(
          await apiRequest("/products", {
            method: "POST",
            body: JSON.stringify(payload)
          })
        );
      }

      case "bulk_upsert_products": {
        return jsonResponse(
          await apiRequest("/products/bulk", {
            method: "POST",
            body: JSON.stringify({
              upsert: toolArgs.upsert !== false,
              products: toolArgs.products || []
            })
          })
        );
      }

      case "update_product": {
        const { id, ...updates } = toolArgs;
        if (!id) throw new Error("Product 'id' is required.");
        return jsonResponse(
          await apiRequest(`/products/${encodeURIComponent(String(id))}`, {
            method: "PATCH",
            body: JSON.stringify(updates)
          })
        );
      }

      case "adjust_stock": {
        const { id, quantityChange, reason, referenceId, note } = toolArgs;
        if (!id) throw new Error("Product 'id' is required.");
        return jsonResponse(
          await apiRequest(`/products/${encodeURIComponent(String(id))}/stock`, {
            method: "PATCH",
            body: JSON.stringify({ quantityChange, reason, referenceId, note })
          })
        );
      }

      case "upload_product_image": {
        const { id, filePath, imageUrl, imageBase64 } = toolArgs;
        if (!id) throw new Error("Product 'id' is required.");
        let resolvedBase64 = imageBase64;
        if (filePath) {
          resolvedBase64 = readLocalFileAsBase64(String(filePath));
        }
        if (!resolvedBase64 && !imageUrl) {
          throw new Error("Provide one of 'filePath', 'imageUrl', or 'imageBase64' to upload a product photo.");
        }
        return jsonResponse(
          await apiRequest(`/products/${encodeURIComponent(String(id))}/image`, {
            method: "POST",
            body: JSON.stringify({
              imageBase64: resolvedBase64,
              imageUrl
            })
          })
        );
      }

      case "delete_product_image": {
        const { id } = toolArgs;
        if (!id) throw new Error("Product 'id' is required.");
        return jsonResponse(
          await apiRequest(`/products/${encodeURIComponent(String(id))}/image`, {
            method: "DELETE"
          })
        );
      }

      case "delete_product": {
        const { id } = toolArgs;
        if (!id) throw new Error("Product 'id' is required to delete.");
        return jsonResponse(
          await apiRequest(`/products/${encodeURIComponent(String(id))}`, {
            method: "DELETE"
          })
        );
      }

      // ----------------------------------------------------------------------
      // 3. STOCK MOVEMENTS & STOCK COUNTS
      // ----------------------------------------------------------------------
      case "list_stock_movements": {
        const qp = new URLSearchParams();
        if (toolArgs.productId) qp.set("productId", String(toolArgs.productId));
        if (toolArgs.type) qp.set("type", String(toolArgs.type));
        if (toolArgs.limit !== undefined) qp.set("limit", String(toolArgs.limit));
        if (toolArgs.offset !== undefined) qp.set("offset", String(toolArgs.offset));
        return jsonResponse(await apiRequest(`/stock/movements?${qp.toString()}`));
      }

      case "list_stock_counts": {
        const qp = new URLSearchParams();
        if (toolArgs.status) qp.set("status", String(toolArgs.status));
        if (toolArgs.limit !== undefined) qp.set("limit", String(toolArgs.limit));
        if (toolArgs.offset !== undefined) qp.set("offset", String(toolArgs.offset));
        return jsonResponse(await apiRequest(`/stock/counts?${qp.toString()}`));
      }

      case "get_stock_count": {
        if (!toolArgs.id) throw new Error("Stock count 'id' is required.");
        return jsonResponse(await apiRequest(`/stock/counts/${encodeURIComponent(String(toolArgs.id))}`));
      }

      case "create_stock_count": {
        return jsonResponse(
          await apiRequest("/stock/counts", {
            method: "POST",
            body: JSON.stringify(toolArgs)
          })
        );
      }

      case "update_stock_count": {
        const { id, ...updates } = toolArgs;
        if (!id) throw new Error("Stock count 'id' is required.");
        return jsonResponse(
          await apiRequest(`/stock/counts/${encodeURIComponent(String(id))}`, {
            method: "PATCH",
            body: JSON.stringify(updates)
          })
        );
      }

      case "delete_stock_count": {
        if (!toolArgs.id) throw new Error("Stock count 'id' is required.");
        return jsonResponse(
          await apiRequest(`/stock/counts/${encodeURIComponent(String(toolArgs.id))}`, {
            method: "DELETE"
          })
        );
      }

      // ----------------------------------------------------------------------
      // 4. SALES & ORDERS
      // ----------------------------------------------------------------------
      case "list_sales": {
        const qp = new URLSearchParams();
        for (const key of [
          "channel",
          "paymentStatus",
          "fulfillmentStatus",
          "documentStatus",
          "customerId",
          "search",
          "startDate",
          "endDate",
          "limit",
          "offset"
        ]) {
          if (toolArgs[key] !== undefined && toolArgs[key] !== "") {
            qp.set(key, String(toolArgs[key]));
          }
        }
        if (toolArgs.includeArchived) qp.set("includeArchived", "true");
        return jsonResponse(await apiRequest(`/sales?${qp.toString()}`));
      }

      case "get_sale": {
        if (!toolArgs.id) throw new Error("Sale 'id' or 'saleNumber' is required.");
        return jsonResponse(await apiRequest(`/sales/${encodeURIComponent(String(toolArgs.id))}`));
      }

      case "record_sale": {
        return jsonResponse(
          await apiRequest("/sales", {
            method: "POST",
            body: JSON.stringify(toolArgs)
          })
        );
      }

      case "update_sale": {
        const { id, ...updates } = toolArgs;
        if (!id) throw new Error("Sale 'id' is required.");
        return jsonResponse(
          await apiRequest(`/sales/${encodeURIComponent(String(id))}`, {
            method: "PATCH",
            body: JSON.stringify(updates)
          })
        );
      }

      case "cancel_sale": {
        const { id } = toolArgs;
        if (!id) throw new Error("Sale order 'id' is required to cancel.");
        return jsonResponse(
          await apiRequest(`/sales/${encodeURIComponent(String(id))}/cancel`, {
            method: "POST"
          })
        );
      }

      case "delete_sale": {
        const { id, restoreStock } = toolArgs;
        if (!id) throw new Error("Sale 'id' is required to delete.");
        const qp = restoreStock === false ? "?restoreStock=false" : "";
        return jsonResponse(
          await apiRequest(`/sales/${encodeURIComponent(String(id))}${qp}`, {
            method: "DELETE"
          })
        );
      }

      // ----------------------------------------------------------------------
      // 5. CUSTOMERS
      // ----------------------------------------------------------------------
      case "list_customers": {
        const qp = new URLSearchParams();
        if (toolArgs.search) qp.set("search", String(toolArgs.search));
        if (toolArgs.channel) qp.set("channel", String(toolArgs.channel));
        if (toolArgs.includeArchived) qp.set("includeArchived", "true");
        if (toolArgs.limit !== undefined) qp.set("limit", String(toolArgs.limit));
        if (toolArgs.offset !== undefined) qp.set("offset", String(toolArgs.offset));
        return jsonResponse(await apiRequest(`/customers?${qp.toString()}`));
      }

      case "get_customer": {
        if (!toolArgs.id) throw new Error("Customer 'id' is required.");
        return jsonResponse(await apiRequest(`/customers/${encodeURIComponent(String(toolArgs.id))}`));
      }

      case "add_customer": {
        return jsonResponse(
          await apiRequest("/customers", {
            method: "POST",
            body: JSON.stringify(toolArgs)
          })
        );
      }

      case "update_customer": {
        const { id, ...updates } = toolArgs;
        if (!id) throw new Error("Customer 'id' is required.");
        return jsonResponse(
          await apiRequest(`/customers/${encodeURIComponent(String(id))}`, {
            method: "PATCH",
            body: JSON.stringify(updates)
          })
        );
      }

      case "delete_customer": {
        const { id } = toolArgs;
        if (!id) throw new Error("Customer 'id' is required.");
        return jsonResponse(
          await apiRequest(`/customers/${encodeURIComponent(String(id))}`, {
            method: "DELETE"
          })
        );
      }

      // ----------------------------------------------------------------------
      // 6. SHIPMENTS & CARRIERS
      // ----------------------------------------------------------------------
      case "list_shipments": {
        const qp = new URLSearchParams();
        for (const key of ["status", "carrier", "saleId", "saleNumber", "search", "limit", "offset"]) {
          if (toolArgs[key] !== undefined && toolArgs[key] !== "") {
            qp.set(key, String(toolArgs[key]));
          }
        }
        return jsonResponse(await apiRequest(`/shipments?${qp.toString()}`));
      }

      case "get_shipment": {
        if (!toolArgs.id) throw new Error("Shipment 'id', 'trackingNumber', or 'saleNumber' is required.");
        return jsonResponse(await apiRequest(`/shipments/${encodeURIComponent(String(toolArgs.id))}`));
      }

      case "create_shipment": {
        return jsonResponse(
          await apiRequest("/shipments", {
            method: "POST",
            body: JSON.stringify(toolArgs)
          })
        );
      }

      case "update_shipment": {
        const { id, ...updates } = toolArgs;
        if (!id) throw new Error("Shipment 'id' is required.");
        return jsonResponse(
          await apiRequest(`/shipments/${encodeURIComponent(String(id))}`, {
            method: "PATCH",
            body: JSON.stringify(updates)
          })
        );
      }

      case "delete_shipment": {
        if (!toolArgs.id) throw new Error("Shipment 'id' is required.");
        return jsonResponse(
          await apiRequest(`/shipments/${encodeURIComponent(String(toolArgs.id))}`, {
            method: "DELETE"
          })
        );
      }

      case "get_carriers": {
        return jsonResponse(await apiRequest("/shipments/carriers/list"));
      }

      case "update_carriers": {
        return jsonResponse(
          await apiRequest("/shipments/carriers/list", {
            method: "PUT",
            body: JSON.stringify({ carriers: toolArgs.carriers || [] })
          })
        );
      }

      // ----------------------------------------------------------------------
      // 7. DOCUMENTS (INVOICES & RECEIPTS)
      // ----------------------------------------------------------------------
      case "list_documents": {
        const qp = new URLSearchParams();
        if (toolArgs.type) qp.set("type", String(toolArgs.type));
        if (toolArgs.status) qp.set("status", String(toolArgs.status));
        if (toolArgs.sale_number) qp.set("saleNumber", String(toolArgs.sale_number));
        if (toolArgs.sale_id) qp.set("saleId", String(toolArgs.sale_id));
        if (toolArgs.search) qp.set("search", String(toolArgs.search));
        if (toolArgs.limit !== undefined) qp.set("limit", String(toolArgs.limit));
        if (toolArgs.offset !== undefined) qp.set("offset", String(toolArgs.offset));
        return jsonResponse(await apiRequest(`/documents?${qp.toString()}`));
      }

      case "get_document": {
        if (!toolArgs.id) throw new Error("Document 'id' is required.");
        return jsonResponse(await apiRequest(`/documents/${encodeURIComponent(String(toolArgs.id))}`));
      }

      case "create_document": {
        const payload = {
          type: toolArgs.type || "receipt",
          status: toolArgs.status || "completed",
          saleId: toolArgs.sale_id,
          saleNumber: toolArgs.sale_number,
          customerName: toolArgs.customer_name,
          items: toolArgs.items,
          taxRate: toolArgs.tax_rate,
          taxIncluded: toolArgs.tax_included,
          subtotal: toolArgs.subtotal,
          grandTotal: toolArgs.grand_total,
          currency: toolArgs.currency,
          issueDate: toolArgs.issue_date,
          notes: toolArgs.notes || ""
        };
        return jsonResponse(
          await apiRequest("/documents", {
            method: "POST",
            body: JSON.stringify(payload)
          })
        );
      }

      case "update_document": {
        const { id, customer_name, tax_rate, tax_included, ...rest } = toolArgs;
        if (!id) throw new Error("Document 'id' is required.");
        const payload: Record<string, any> = { ...rest };
        if (customer_name !== undefined) payload.customerName = customer_name;
        if (tax_rate !== undefined) payload.taxRate = tax_rate;
        if (tax_included !== undefined) payload.taxIncluded = tax_included;
        return jsonResponse(
          await apiRequest(`/documents/${encodeURIComponent(String(id))}`, {
            method: "PATCH",
            body: JSON.stringify(payload)
          })
        );
      }

      case "delete_document": {
        if (!toolArgs.id) throw new Error("Document 'id' is required.");
        return jsonResponse(
          await apiRequest(`/documents/${encodeURIComponent(String(toolArgs.id))}`, {
            method: "DELETE"
          })
        );
      }

      case "export_document_text": {
        const docId = String(toolArgs.id || "");
        if (!docId) throw new Error("Document 'id' is required.");
        const result = await apiRequest(`/documents/${encodeURIComponent(docId)}`);
        const doc = result.document;
        if (!doc) {
          throw new Error(`Document '${docId}' not found.`);
        }

        const divider = "------------------------------------------";
        const doubleDivider = "==========================================";
        const itemsText = (doc.items || [])
          .map((it: any) => {
            const qty = it.quantity || 1;
            const unitP = Number(it.price ?? it.unitPrice ?? 0);
            const price = unitP.toLocaleString("en-US", { minimumFractionDigits: 2 });
            const total = (qty * unitP).toLocaleString("en-US", { minimumFractionDigits: 2 });
            return `${String(it.name || it.productName || "Item").padEnd(24)} ${String(qty).padStart(3)} x ${price.padStart(6)} = ${total.padStart(8)}`;
          })
          .join("\n");

        const receiptText = [
          doubleDivider,
          "           CHIRAK STORE DOCUMENT",
          `         ${String(doc.type || "RECEIPT").toUpperCase()}`,
          doubleDivider,
          `Document No : ${doc.documentNumber}`,
          `Order No    : ${doc.saleNumber || "N/A"}`,
          `Customer    : ${doc.customerName || "Walk-in Customer"}`,
          `Date        : ${new Date(doc.issueDate || doc.createdAt).toLocaleString()}`,
          `Status      : ${doc.status || "Completed"}`,
          divider,
          "Item                     Qty      Price     Total",
          divider,
          itemsText || "(Linked Order Total)",
          divider,
          `Subtotal    : ${Number(doc.subtotal || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} ${doc.currency}`,
          `Tax/VAT     : ${Number(doc.taxAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} ${doc.currency} (${doc.taxRate || 0}%)`,
          `GRAND TOTAL : ${Number(doc.grandTotal || doc.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })} ${doc.currency}`,
          doubleDivider,
          doc.notes ? `Notes: ${doc.notes}\n${divider}` : "",
          "       Thank you for your business!",
          doubleDivider
        ]
          .filter(Boolean)
          .join("\n");

        return {
          content: [{ type: "text", text: receiptText }]
        };
      }

      // ----------------------------------------------------------------------
      // 8. ANALYTICS & FINANCIAL REPORTS
      // ----------------------------------------------------------------------
      case "get_sales_report": {
        const qp = new URLSearchParams();
        qp.set("period", String(toolArgs.period || "today"));
        if (toolArgs.startDate) qp.set("startDate", String(toolArgs.startDate));
        if (toolArgs.endDate) qp.set("endDate", String(toolArgs.endDate));
        if (toolArgs.currency) qp.set("currency", String(toolArgs.currency));
        return jsonResponse(await apiRequest(`/reports/summary?${qp.toString()}`));
      }

      // ----------------------------------------------------------------------
      // 9. BUSINESS PROFILE & STOREFRONT 2.0 CONTROL
      // ----------------------------------------------------------------------
      case "get_business_profile": {
        return jsonResponse(await apiRequest("/profile"));
      }

      case "update_business_profile": {
        return jsonResponse(
          await apiRequest("/profile", {
            method: "PATCH",
            body: JSON.stringify(toolArgs)
          })
        );
      }

      case "upload_business_logo": {
        const { filePath, imageUrl, imageBase64 } = toolArgs;
        let resolvedBase64 = imageBase64;
        if (filePath) {
          resolvedBase64 = readLocalFileAsBase64(String(filePath));
        }
        if (!resolvedBase64 && !imageUrl) {
          throw new Error("Provide one of 'filePath', 'imageUrl', or 'imageBase64' to upload a business logo.");
        }
        return jsonResponse(
          await apiRequest("/profile/logo", {
            method: "POST",
            body: JSON.stringify({ imageBase64: resolvedBase64, imageUrl })
          })
        );
      }

      case "delete_business_logo": {
        return jsonResponse(
          await apiRequest("/profile/logo", {
            method: "DELETE"
          })
        );
      }

      case "get_storefront": {
        return jsonResponse(await apiRequest("/storefront"));
      }

      case "update_storefront": {
        return jsonResponse(
          await apiRequest("/storefront", {
            method: "PATCH",
            body: JSON.stringify(toolArgs)
          })
        );
      }

      case "publish_storefront": {
        return jsonResponse(
          await apiRequest("/storefront/publish", {
            method: "POST",
            body: JSON.stringify({})
          })
        );
      }

      case "toggle_storefront_status": {
        return jsonResponse(
          await apiRequest("/storefront/status", {
            method: "POST",
            body: JSON.stringify(toolArgs)
          })
        );
      }

      case "change_storefront_slug": {
        if (!toolArgs.newSlug) throw new Error("'newSlug' is required.");
        return jsonResponse(
          await apiRequest("/storefront/slug", {
            method: "POST",
            body: JSON.stringify({ newSlug: toolArgs.newSlug })
          })
        );
      }

      case "rollback_storefront": {
        if (toolArgs.targetVersion === undefined) throw new Error("'targetVersion' is required.");
        return jsonResponse(
          await apiRequest("/storefront/rollback", {
            method: "POST",
            body: JSON.stringify({ targetVersion: toolArgs.targetVersion })
          })
        );
      }

      case "list_storefront_leads": {
        const qp = new URLSearchParams();
        for (const key of ["status", "channel", "search", "limit", "offset"]) {
          if (toolArgs[key] !== undefined && toolArgs[key] !== "") {
            qp.set(key, String(toolArgs[key]));
          }
        }
        if (toolArgs.isCart) qp.set("isCart", "true");
        return jsonResponse(await apiRequest(`/storefront/leads?${qp.toString()}`));
      }

      case "update_storefront_lead": {
        const { id, status } = toolArgs;
        if (!id || !status) throw new Error("Both 'id' and 'status' are required.");
        return jsonResponse(
          await apiRequest(`/storefront/leads/${encodeURIComponent(String(id))}`, {
            method: "PATCH",
            body: JSON.stringify({ status })
          })
        );
      }

      case "convert_storefront_lead_to_sale": {
        const { id, ...options } = toolArgs;
        if (!id) throw new Error("Storefront lead 'id' is required.");
        return jsonResponse(
          await apiRequest(`/storefront/leads/${encodeURIComponent(String(id))}/convert`, {
            method: "POST",
            body: JSON.stringify(options)
          })
        );
      }

      case "delete_storefront_lead": {
        if (!toolArgs.id) throw new Error("Storefront lead 'id' is required.");
        return jsonResponse(
          await apiRequest(`/storefront/leads/${encodeURIComponent(String(toolArgs.id))}`, {
            method: "DELETE"
          })
        );
      }

      default: {
        const v22Res = await handleV22Tool(name, toolArgs, apiRequest);
        if (v22Res !== undefined) {
          return jsonResponse(v22Res);
        }
        return {
          content: [{ type: "text", text: `Unknown tool name: '${name}'` }],
          isError: true
        };
      }
    }
  } catch (error: any) {
    return {
      content: [{ type: "text", text: `Error executing tool '${name}': ${error.message}` }],
      isError: true
    };
  }
});

// Start Stdio Transport
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Chirak MCP Server v2.2.0 running on stdio.");
}

main().catch((error) => {
  console.error("Fatal error starting Chirak MCP Server:", error);
  process.exit(1);
});
