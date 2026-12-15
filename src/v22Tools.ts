import { Tool } from "@modelcontextprotocol/sdk/types.js";
/**
 * Chirak MCP v2.2 Tool Definitions & Dispatch Handlers
 * Covers: Internal EAN-13 Barcode Generation, Live Digital Receipts, Customer Credit Ledger,
 * Operating Expenses, Supplier Purchase Orders, and 30-Day Inventory Velocity / Dead-Stock Forecast.
 * Strictly under 245 lines, zero emoji.
 */
const STD_OUT = { type: "object" as const,
  properties: { success: { type: "boolean", description: "Status of the tool execution." },
    data: { type: "object", description: "Result data payload from Chirak Cloud API." }
  }
};
export const TOOLS_V22: Tool[] = [
  { name: "generate_product_barcode",
    description: "Generate and save an internal GS1 prefix-200 EAN-13 barcode (Modulo-10 verified) for an unbarcoded product.",
    inputSchema: { type: "object",
      properties: { id: { type: "string", description: "Product UUID (required)." },
        overwrite: { type: "boolean", description: "Overwrite existing barcode if already present (default: false)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUT
  },
  { name: "create_live_receipt_link",
    description: "Generate a privacy-safe live digital receipt & shipment tracking share URL (https://chirak.app/r/:token) for a sale order.",
    inputSchema: { type: "object",
      properties: { id: { type: "string", description: "Sale UUID or saleNumber (required)." } },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUT
  },
  { name: "revoke_live_receipt_link",
    description: "Revoke a previously shared live digital receipt link for a sale order.",
    inputSchema: { type: "object",
      properties: { id: { type: "string", description: "Sale UUID (required)." } },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUT
  },
  { name: "get_customer_ledger",
    description: "Retrieve a customer's credit/tab account ledger (veresiye/cari): total billed, total paid, open receivable balance, unpaid/partial orders, and payment history.",
    inputSchema: { type: "object",
      properties: { customerId: { type: "string", description: "Customer UUID (required)." } },
      required: ["customerId"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUT
  },
  { name: "list_customer_payments",
    description: "List balance/installment payments collected from a specific customer.",
    inputSchema: { type: "object",
      properties: { customerId: { type: "string", description: "Customer UUID (required)." } },
      required: ["customerId"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUT
  },
  { name: "record_customer_payment",
    description: "Record a customer balance collection / installment payment and optionally apply it toward an open/partial sale order.",
    inputSchema: { type: "object",
      properties: { customerId: { type: "string", description: "Customer UUID (required)." },
        amount: { type: "number", description: "Collected payment amount (required)." },
        method: { type: "string", enum: ["cash", "card", "bank_transfer", "other"], description: "Payment method." },
        saleId: { type: "string", description: "Optional open Sale UUID to apply payment against." },
        currency: { type: "string", description: "Optional ISO currency code." },
        note: { type: "string", description: "Optional payment memo." }
      },
      required: ["customerId", "amount"]
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUT
  },
  { name: "delete_customer_payment",
    description: "Delete a customer balance payment entry.",
    inputSchema: { type: "object",
      properties: { customerId: { type: "string", description: "Customer UUID (required)." },
        paymentId: { type: "string", description: "Payment UUID (required)." }
      },
      required: ["customerId", "paymentId"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUT
  },
  { name: "list_expenses",
    description: "List business operating expenses filtered by category or date range, including converted total expense sum.",
    inputSchema: { type: "object",
      properties: {
        category: { type: "string", description: "Category filter: rent, inventory_purchase, shipping, marketing, salary, utilities, tax, other." },
        startDate: { type: "string", description: "Start date (YYYY-MM-DD)." },
        endDate: { type: "string", description: "End date (YYYY-MM-DD)." },
        limit: { type: "number", description: "Max records (default: 100)." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUT
  },
  { name: "add_expense",
    description: "Record a business operating expense (rent, wholesale purchase, shipping, ads, utilities, tax) to compute true Net Cash Profit.",
    inputSchema: { type: "object",
      properties: { title: { type: "string", description: "Expense title or vendor (required)." },
        amount: { type: "number", description: "Expense amount (required)." },
        category: { type: "string", enum: ["rent", "inventory_purchase", "shipping", "marketing", "salary", "utilities", "tax", "other"] },
        currency: { type: "string", description: "Optional ISO currency code." },
        expenseDate: { type: "string", description: "Optional ISO/YYYY-MM-DD date." },
        notes: { type: "string", description: "Optional memo." }
      },
      required: ["title", "amount"]
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUT
  },
  { name: "delete_expense",
    description: "Delete an operating expense record.",
    inputSchema: { type: "object",
      properties: { id: { type: "string", description: "Expense UUID (required)." } },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUT
  },
  { name: "list_purchase_orders",
    description: "List supplier Purchase Orders (POs) filtered by status ('draft', 'ordered', 'received', 'cancelled').",
    inputSchema: { type: "object",
      properties: { status: { type: "string", enum: ["draft", "ordered", "received", "cancelled"] } }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUT
  },
  { name: "create_purchase_order",
    description: "Create a supplier Purchase Order with itemized quantities and unit costs.",
    inputSchema: { type: "object",
      properties: { supplierName: { type: "string", description: "Supplier / wholesaler name." },
        supplierPhone: { type: "string", description: "Supplier phone for WhatsApp order sharing." },
        notes: { type: "string" },
        items: { type: "array",
          items: { type: "object",
            properties: { productId: { type: "string" },
              productName: { type: "string" },
              sku: { type: "string" },
              quantity: { type: "number" },
              unitCost: { type: "number" }
            },
            required: ["productName", "quantity"]
          }
        }
      },
      required: ["items"]
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUT
  },
  { name: "generate_low_stock_purchase_order",
    description: "Auto-generate a draft supplier Purchase Order from all active products currently at or below minimumStock.",
    inputSchema: { type: "object",
      properties: {
        supplierName: { type: "string", description: "Optional supplier name (default: 'Primary Supplier')." },
        supplierPhone: { type: "string" },
        notes: { type: "string" }
      }
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUT
  },
  { name: "update_purchase_order",
    description: "Update a Purchase Order's status. Setting status='received' automatically adds ordered quantities into inventory stock!",
    inputSchema: { type: "object",
      properties: { id: { type: "string", description: "Purchase Order UUID (required)." },
        status: { type: "string", enum: ["draft", "ordered", "received", "cancelled"] },
        receiveIntoInventory: { type: "boolean", description: "Auto-increment product stocks when status transitions to 'received' (default: true)." },
        notes: { type: "string" }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUT
  },
  { name: "delete_purchase_order",
    description: "Delete a supplier Purchase Order record.",
    inputSchema: { type: "object", properties: { id: { type: "string", description: "Purchase Order UUID (required)." } }, required: ["id"] },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUT
  },
  { name: "get_inventory_velocity_report",
    description: "Calculate 30-day sales velocity, depleting-soon stockout forecast (<=14 days left), and dead-stock tied capital.",
    inputSchema: { type: "object",
      properties: { deadDays: { type: "number", description: "Inactivity threshold in days for dead-stock detection (default: 45)." } }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUT
  }
];
export async function handleV22Tool(
  name: string,
  toolArgs: Record<string, any>,
  apiRequest: (endpoint: string, options?: RequestInit) => Promise<any>
): Promise<any | undefined> { switch (name) {
    case "generate_product_barcode":
      return apiRequest(`/products/${encodeURIComponent(String(toolArgs.id))}/barcode/generate`, { method: "POST",
        body: JSON.stringify({ overwrite: Boolean(toolArgs.overwrite) })
      });
    case "create_live_receipt_link":
      return apiRequest(`/sales/${encodeURIComponent(String(toolArgs.id))}/live-receipt`, { method: "POST" });
    case "revoke_live_receipt_link":
      return apiRequest(`/sales/${encodeURIComponent(String(toolArgs.id))}/live-receipt`, { method: "DELETE" });
    case "get_customer_ledger":
      return apiRequest(`/customers/${encodeURIComponent(String(toolArgs.customerId))}/ledger`);
    case "list_customer_payments":
      return apiRequest(`/customers/${encodeURIComponent(String(toolArgs.customerId))}/payments`);
    case "record_customer_payment": { const { customerId, ...rest } = toolArgs;
      return apiRequest(`/customers/${encodeURIComponent(String(customerId))}/payments`, { method: "POST", body: JSON.stringify(rest) });
    }
    case "delete_customer_payment":
      return apiRequest(`/customers/${encodeURIComponent(String(toolArgs.customerId))}/payments/${encodeURIComponent(String(toolArgs.paymentId))}`, { method: "DELETE" });
    case "list_expenses": { const qp = new URLSearchParams();
      for (const k of ["category", "startDate", "endDate", "limit"]) if (toolArgs[k]) qp.set(k, String(toolArgs[k]));
      return apiRequest(`/expenses?${qp.toString()}`);
    }
    case "add_expense":
      return apiRequest("/expenses", { method: "POST", body: JSON.stringify(toolArgs) });
    case "delete_expense":
      return apiRequest(`/expenses/${encodeURIComponent(String(toolArgs.id))}`, { method: "DELETE" });
    case "list_purchase_orders": {
      const qp = toolArgs.status ? `?status=${encodeURIComponent(String(toolArgs.status))}` : "";
      return apiRequest(`/purchase-orders${qp}`);
    }
    case "create_purchase_order":
      return apiRequest("/purchase-orders", { method: "POST", body: JSON.stringify(toolArgs) });
    case "generate_low_stock_purchase_order":
      return apiRequest("/purchase-orders/from-low-stock", { method: "POST", body: JSON.stringify(toolArgs) });
    case "update_purchase_order": { const { id, ...rest } = toolArgs;
      return apiRequest(`/purchase-orders/${encodeURIComponent(String(id))}`, { method: "PATCH", body: JSON.stringify(rest) });
    }
    case "delete_purchase_order":
      return apiRequest(`/purchase-orders/${encodeURIComponent(String(toolArgs.id))}`, { method: "DELETE" });
    case "get_inventory_velocity_report": {
      const qp = toolArgs.deadDays ? `?deadDays=${encodeURIComponent(String(toolArgs.deadDays))}` : "";
      return apiRequest(`/reports/velocity${qp}`);
    }
    default:
      return undefined;
  }
}
