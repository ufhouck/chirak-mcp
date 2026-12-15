import { Tool } from "@modelcontextprotocol/sdk/types.js";
import { TOOLS_V22 } from "./v22Tools.js";

const STD_OUTPUT_SCHEMA = {
  type: "object" as const,
  properties: {
    success: { type: "boolean", description: "Status of the tool execution." },
    data: { type: "object", description: "Result data payload from Chirak Cloud API." }
  }
};

export const TOOLS: Tool[] = [
  // ============================================================================
  // 1. HELP & STORE OVERVIEW
  // ============================================================================
  {
    name: "get_chirak_help",
    description:
      "Returns a complete operational guide to Chirak v2.1 capabilities (inventory, photos, stock counts, sales, customers, shipments, documents, reports, business profile, and Storefront 2.0), active store metrics, and example AI workflows.",
    inputSchema: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          description:
            "Optional topic filter: 'products', 'stock', 'sales', 'customers', 'shipments', 'documents', 'reports', 'storefront', 'profile', or 'general'."
        }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "help",
    description:
      "Quick operational cheat-sheet for Chirak v2.1 store capabilities, live today metrics, and recommended AI prompt patterns.",
    inputSchema: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          description: "Optional topic filter."
        }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },

  // ============================================================================
  // 2. PRODUCTS & PRODUCT PHOTOS
  // ============================================================================
  {
    name: "get_inventory",
    description:
      "Fetch inventory products from Chirak with filters for category, low-stock threshold, active/archived state, and pagination (up to 500 items per page).",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Optional category name filter (e.g. 'Coffee', 'Clothing')." },
        low_stock_only: { type: "boolean", description: "If true, only returns products at or below minimumStock." },
        active_only: { type: "boolean", description: "If true, only returns active products." },
        include_archived: { type: "boolean", description: "If true, includes archived products (default: false)." },
        limit: { type: "number", description: "Maximum number of products to return (default: 50, max: 500)." },
        offset: { type: "number", description: "Pagination offset (default: 0)." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "search_product",
    description: "Search products in Chirak by name, description, SKU code, barcode, category, or warehouse location.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query string (name, SKU, barcode, or location)." },
        limit: { type: "number", description: "Max items to return (default: 50, max: 500)." }
      },
      required: ["query"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "get_product",
    description: "Retrieve full details of a single product by its Product UUID, barcode, or SKU code.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Product UUID, barcode, or SKU code (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "add_product",
    description:
      "Add a new product to Chirak inventory with pricing, cost, initial stock, SKU, barcode, shelf location, description, and optional product photo (from local filePath, imageUrl, or base64).",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Full product title/name (required)." },
        description: { type: "string", description: "Product description or specifications." },
        sellingPrice: { type: "number", description: "Retail selling price (required)." },
        costPrice: { type: "number", description: "Purchase or wholesale cost price (default: 0)." },
        stockQuantity: { type: "number", description: "Initial physical stock quantity (default: 0)." },
        minimumStock: { type: "number", description: "Low stock alert threshold (default: 5)." },
        category: { type: "string", description: "Category name (default: 'General')." },
        sku: { type: "string", description: "Stock Keeping Unit code (e.g. 'CHK-ETH-250')." },
        barcode: { type: "string", description: "EAN-13, UPC, QR, or Code 128 barcode." },
        unit: { type: "string", description: "Unit type: 'Adet', 'Kg', 'Gram', 'Kutu', 'Çift', 'Libre', 'Ons'." },
        location: { type: "string", description: "Warehouse / shelf location (e.g. 'Shelf A1')." },
        currency: { type: "string", description: "ISO currency code (defaults to store's active currency, e.g. 'TRY', 'USD', 'EUR')." },
        isActive: { type: "boolean", description: "Whether product is active (default: true)." },
        imageFilePath: { type: "string", description: "Optional local file path to a product photo to upload immediately." },
        sourceImageUrl: { type: "string", description: "Optional remote HTTP/HTTPS image URL to download, optimize, and attach." },
        imageBase64: { type: "string", description: "Optional base64-encoded image string to upload." }
      },
      required: ["name", "sellingPrice"]
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "bulk_upsert_products",
    description:
      "Batch add or update up to 100 products in a single call. Matches existing items by id, SKU, or barcode when upsert=true. Ideal for supplier invoice parsing or spreadsheet imports.",
    inputSchema: {
      type: "object",
      properties: {
        upsert: {
          type: "boolean",
          description: "If true (default), updates existing products matched by id/SKU/barcode; if false, always creates new products."
        },
        products: {
          type: "array",
          description: "List of product objects (max 100 per call).",
          items: {
            type: "object",
            properties: {
              id: { type: "string", description: "Optional existing Product UUID." },
              name: { type: "string", description: "Product name (required)." },
              description: { type: "string", description: "Product description." },
              sellingPrice: { type: "number", description: "Retail selling price." },
              costPrice: { type: "number", description: "Wholesale cost price." },
              stockQuantity: { type: "number", description: "Exact stock quantity to set." },
              addStockQuantity: { type: "number", description: "Incremental stock quantity to add to existing stock (for restock invoices)." },
              minimumStock: { type: "number", description: "Low stock alert threshold." },
              category: { type: "string", description: "Category name." },
              sku: { type: "string", description: "SKU code." },
              barcode: { type: "string", description: "Barcode string." },
              unit: { type: "string", description: "Unit ('Adet', 'Kg', 'Gram', 'Kutu', 'Çift', 'Libre', 'Ons')." },
              location: { type: "string", description: "Warehouse/shelf location." },
              currency: { type: "string", description: "ISO currency code." }
            },
            required: ["name"]
          }
        }
      },
      required: ["products"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_product",
    description:
      "Update attributes of an existing product (name, description, sellingPrice, costPrice, stockQuantity, minimumStock, category, SKU, barcode, unit, location, currency, isActive, isArchived).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Product UUID (required)." },
        name: { type: "string", description: "Updated product name." },
        description: { type: "string", description: "Updated product description." },
        sellingPrice: { type: "number", description: "Updated retail selling price." },
        costPrice: { type: "number", description: "Updated wholesale cost price." },
        stockQuantity: { type: "number", description: "Updated physical stock quantity." },
        minimumStock: { type: "number", description: "Updated minimum stock alert threshold." },
        category: { type: "string", description: "Updated category name." },
        sku: { type: "string", description: "Updated SKU code." },
        barcode: { type: "string", description: "Updated barcode string." },
        unit: { type: "string", description: "Updated unit type." },
        location: { type: "string", description: "Updated shelf/warehouse location." },
        currency: { type: "string", description: "Updated ISO currency code." },
        isActive: { type: "boolean", description: "Active state." },
        isArchived: { type: "boolean", description: "Archive/unarchive product." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "adjust_stock",
    description:
      "Atomically increment or decrement a product's physical stock (+/-) and record a canonical StockMovement audit entry synced across iPhone, iPad, and Web.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Product UUID (required)." },
        quantityChange: { type: "number", description: "Signed quantity delta (e.g. +15 for restock, -2 for damaged items)." },
        reason: {
          type: "string",
          description: "Movement type: 'stock_in' (or 'purchase'), 'sale', 'adjustment', 'count', 'return', 'damage', 'transfer_in', 'transfer_out'."
        },
        referenceId: { type: "string", description: "Optional invoice or reference number." },
        note: { type: "string", description: "Optional audit note." }
      },
      required: ["id", "quantityChange"]
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "upload_product_image",
    description:
      "Upload or replace a product's photo from a local image file path (filePath), remote URL (imageUrl), or base64 data (imageBase64). Preserves original aspect ratio (max 1200px) and syncs instantly to iOS, Web, and Storefront.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Product UUID (required)." },
        filePath: { type: "string", description: "Local filesystem path to the image (JPG, PNG, WebP, HEIC/GIF)." },
        imageUrl: { type: "string", description: "Remote HTTP/HTTPS image URL to fetch and upload." },
        imageBase64: { type: "string", description: "Base64-encoded image payload or data URI." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "delete_product_image",
    description:
      "Delete a product's photo from Firebase Storage and clear its image fields in Firestore so removal syncs immediately across iOS and Web.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Product UUID whose photo will be deleted (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "delete_product",
    description: "Permanently delete a product and its associated Storage photo from the Chirak catalog.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Product UUID to delete (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },

  // ============================================================================
  // 3. STOCK MOVEMENTS & PHYSICAL STOCK COUNTS
  // ============================================================================
  {
    name: "list_stock_movements",
    description: "Retrieve stock movement audit history (stock_in, sale, adjustment, count, return, damage, transfers) with optional productId or type filters.",
    inputSchema: {
      type: "object",
      properties: {
        productId: { type: "string", description: "Optional Product UUID to view movements for a single product." },
        type: { type: "string", description: "Optional movement type filter: 'stock_in', 'sale', 'adjustment', 'count', 'return', 'damage', 'transfer_in', 'transfer_out'." },
        limit: { type: "number", description: "Max records to return (default: 50, max: 500)." },
        offset: { type: "number", description: "Pagination offset." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "list_stock_counts",
    description: "List physical inventory audit / stock count sessions with expected vs counted totals and discrepancy counts.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", description: "Optional status filter: 'in_progress', 'completed', 'cancelled'." },
        limit: { type: "number", description: "Max sessions to return (default: 50)." },
        offset: { type: "number", description: "Pagination offset." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "get_stock_count",
    description: "Fetch full item-by-item details and discrepancies for a specific stock count session by UUID or countNumber.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Stock count UUID or countNumber (e.g. 'CNT-2026-001')." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "create_stock_count",
    description:
      "Start a physical stock count session (optionally filtered by category or specific items), or set applyImmediately=true to complete the audit and adjust inventory discrepancies in one step.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Optional category filter to audit only one category." },
        onlyProvidedItems: { type: "boolean", description: "If true, includes only the products listed in 'items' rather than the entire catalog." },
        applyImmediately: { type: "boolean", description: "If true, marks the count completed immediately and applies any discrepancies to product stock quantities." },
        notes: { type: "string", description: "Audit session notes." },
        items: {
          type: "array",
          description: "Optional pre-counted product quantities.",
          items: {
            type: "object",
            properties: {
              productId: { type: "string", description: "Product UUID." },
              sku: { type: "string", description: "Product SKU (if UUID not provided)." },
              barcode: { type: "string", description: "Product barcode (if UUID not provided)." },
              countedQuantity: { type: "number", description: "Actual physically counted stock quantity." }
            },
            required: ["countedQuantity"]
          }
        }
      }
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_stock_count",
    description:
      "Update counted quantities on an active stock count session or change status to 'completed' (automatically applying discrepancies to live product stock) or 'cancelled'.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Stock count UUID (required)." },
        status: { type: "string", description: "Updated status: 'in_progress', 'completed', or 'cancelled'." },
        applyToInventory: { type: "boolean", description: "When completing a count, whether to apply discrepancies to live stock (default: true)." },
        notes: { type: "string", description: "Updated audit notes." },
        items: {
          type: "array",
          description: "Updated counted quantities by productId.",
          items: {
            type: "object",
            properties: {
              productId: { type: "string", description: "Product UUID." },
              countedQuantity: { type: "number", description: "Counted physical quantity." }
            },
            required: ["productId", "countedQuantity"]
          }
        }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "delete_stock_count",
    description: "Delete a stock count audit session record.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Stock count UUID to delete (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },

  // ============================================================================
  // 4. SALES & ORDERS
  // ============================================================================
  {
    name: "list_sales",
    description:
      "List sales orders from Chirak with filters by channel/source, paymentStatus, fulfillmentStatus, documentStatus, customerId, date range, or search text.",
    inputSchema: {
      type: "object",
      properties: {
        channel: { type: "string", description: "Filter by channel: 'store', 'whatsapp', 'instagram', 'messenger', 'phone', 'website', 'other'." },
        paymentStatus: { type: "string", description: "Filter by payment status: 'paid', 'unpaid', 'partial', 'refunded'." },
        fulfillmentStatus: { type: "string", description: "Filter by fulfillment status: 'pending', 'shipping', 'delivered', 'cancelled'." },
        documentStatus: { type: "string", description: "Filter by billing document status: 'not_required', 'pending', 'completed'." },
        customerId: { type: "string", description: "Filter orders belonging to a specific Customer UUID." },
        search: { type: "string", description: "Search by order number (ORD-...), customer name/phone, product name/SKU, or notes." },
        startDate: { type: "string", description: "Start date filter (ISO 8601 or YYYY-MM-DD)." },
        endDate: { type: "string", description: "End date filter (ISO 8601 or YYYY-MM-DD)." },
        includeArchived: { type: "boolean", description: "Include archived orders (default: false)." },
        limit: { type: "number", description: "Max orders to return (default: 50, max: 500)." },
        offset: { type: "number", description: "Pagination offset." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "get_sale",
    description: "Retrieve full itemized details of a single sale order by UUID or saleNumber (e.g. 'ORD-2026-001').",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Sale UUID or saleNumber (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "record_sale",
    description:
      "Record a customer sale order and atomically deduct product stocks. Supports unit price overrides, per-item/order % or fixed discounts, manual total price override, customer linking, and historical non-stock-deducted entries.",
    inputSchema: {
      type: "object",
      properties: {
        items: {
          type: "array",
          description: "Ordered line items (at least 1 required).",
          items: {
            type: "object",
            properties: {
              productId: { type: "string", description: "Product UUID (preferred if known)." },
              sku: { type: "string", description: "Product SKU code." },
              barcode: { type: "string", description: "Product barcode." },
              name: { type: "string", description: "Product name." },
              quantity: { type: "number", description: "Quantity sold (minimum 1)." },
              unitPrice: { type: "number", description: "Optional unit price override (defaults to product sellingPrice)." },
              discount: { type: "number", description: "Optional fixed discount amount on this line item." },
              discountPercent: { type: "number", description: "Optional percentage (%) discount on this line item." }
            },
            required: ["quantity"]
          }
        },
        customerId: { type: "string", description: "Optional existing Customer UUID." },
        customerName: { type: "string", description: "Customer full name." },
        customerPhone: { type: "string", description: "Customer phone number." },
        channel: {
          type: "string",
          description: "Sales channel: 'store', 'whatsapp', 'instagram', 'messenger', 'phone', 'website', 'other'."
        },
        paymentStatus: { type: "string", description: "Payment status: 'paid' (default), 'unpaid', 'partial', 'refunded'." },
        fulfillmentStatus: { type: "string", description: "Fulfillment status: 'pending', 'shipping', 'delivered', 'cancelled'." },
        documentStatus: { type: "string", description: "Document status: 'pending', 'completed', 'not_required'." },
        shippingAddressNeeded: { type: "boolean", description: "Whether order requires shipping delivery." },
        discount: { type: "number", description: "Optional fixed order-level discount amount." },
        discountPercent: { type: "number", description: "Optional percentage (%) order-level discount." },
        tax: { type: "number", description: "Optional tax amount." },
        totalAmount: { type: "number", description: "Optional manual final total price override." },
        currency: { type: "string", description: "ISO currency code (defaults to store's active currency)." },
        deductStock: { type: "boolean", description: "Whether to deduct product stock from inventory (default: true; set false for historical sales)." },
        notes: { type: "string", description: "Order notes or special instructions." }
      },
      required: ["items"]
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_sale",
    description:
      "Update an existing sale order's paymentStatus, fulfillmentStatus, documentStatus, discounts, manual totalAmount, items, customer details, notes, or archive state.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Sale UUID or saleNumber (required)." },
        paymentStatus: { type: "string", description: "'paid', 'unpaid', 'partial', or 'refunded'." },
        fulfillmentStatus: { type: "string", description: "'pending', 'shipping', 'delivered', or 'cancelled'." },
        documentStatus: { type: "string", description: "'not_required', 'pending', or 'completed'." },
        channel: { type: "string", description: "Updated sales channel." },
        shippingAddressNeeded: { type: "boolean", description: "Whether shipping is needed." },
        discount: { type: "number", description: "Updated fixed order discount." },
        discountPercent: { type: "number", description: "Updated percentage (%) order discount." },
        tax: { type: "number", description: "Updated tax amount." },
        totalAmount: { type: "number", description: "Manual final total price override." },
        currency: { type: "string", description: "Updated ISO currency code." },
        customerName: { type: "string", description: "Updated customer name." },
        customerPhone: { type: "string", description: "Updated customer phone." },
        notes: { type: "string", description: "Updated order notes." },
        isArchived: { type: "boolean", description: "Archive or unarchive order." },
        items: {
          type: "array",
          description: "Optional replacement items array.",
          items: {
            type: "object",
            properties: {
              productId: { type: "string" },
              productName: { type: "string" },
              sku: { type: "string" },
              quantity: { type: "number" },
              unitPrice: { type: "number" },
              discount: { type: "number" }
            },
            required: ["quantity", "unitPrice"]
          }
        }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "cancel_sale",
    description: "Cancel a sale order and automatically restore deducted item quantities back into physical store inventory.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Sale UUID or saleNumber to cancel (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "delete_sale",
    description: "Permanently delete a sale order record (restores deducted stock by default unless restoreStock=false).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Sale UUID to delete (required)." },
        restoreStock: { type: "boolean", description: "Whether to restore deducted stock if order was active (default: true)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },

  // ============================================================================
  // 5. CUSTOMERS
  // ============================================================================
  {
    name: "list_customers",
    description:
      "Retrieve customer directory with dynamically computed lifetime spending (totalSpent), orderCount, and lastOrderAt.",
    inputSchema: {
      type: "object",
      properties: {
        search: { type: "string", description: "Search by name, phone, email, socialHandle, or VIP notes." },
        channel: { type: "string", description: "Filter by channel: 'Mağaza / Telefon', 'WhatsApp', 'Instagram', 'Telegram', 'TikTok', 'Diğer'." },
        includeArchived: { type: "boolean", description: "Include archived customers (default: false)." },
        limit: { type: "number", description: "Max customers to return (default: 50, max: 500)." },
        offset: { type: "number", description: "Pagination offset." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "get_customer",
    description: "Retrieve a single customer's contact profile and lifetime spending metrics by Customer UUID.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Customer UUID (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "add_customer",
    description: "Add a new customer contact profile to Chirak.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Customer full name (required)." },
        phone: { type: "string", description: "Customer phone number." },
        email: { type: "string", description: "Customer email address." },
        address: { type: "string", description: "Delivery / billing address." },
        channel: { type: "string", description: "Primary channel: 'Mağaza / Telefon', 'WhatsApp', 'Instagram', 'Telegram', 'TikTok', 'Diğer'." },
        socialHandle: { type: "string", description: "Social media username (e.g. '@selin')." },
        notes: { type: "string", description: "VIP notes or customer preferences." }
      },
      required: ["name"]
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_customer",
    description: "Update contact details, delivery address, social handle, notes, or archive status of an existing customer.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Customer UUID (required)." },
        name: { type: "string", description: "Updated full name." },
        phone: { type: "string", description: "Updated phone number." },
        email: { type: "string", description: "Updated email address." },
        address: { type: "string", description: "Updated delivery/billing address." },
        channel: { type: "string", description: "Updated channel." },
        socialHandle: { type: "string", description: "Updated social handle." },
        notes: { type: "string", description: "Updated VIP notes." },
        isArchived: { type: "boolean", description: "Archive or unarchive customer." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "delete_customer",
    description: "Permanently delete a customer profile from Chirak.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Customer UUID to delete (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },

  // ============================================================================
  // 6. SHIPMENTS & CARRIERS
  // ============================================================================
  {
    name: "list_shipments",
    description: "List shipment tracking records with optional filters for status, carrier, linked sale, or search query.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", description: "Filter by status: 'preparing', 'shipped', 'in_transit', 'delivered'." },
        carrier: { type: "string", description: "Filter by carrier name (e.g. 'DHL', 'FedEx', 'UPS', 'Yurtiçi Kargo')." },
        saleId: { type: "string", description: "Filter by linked Sale UUID." },
        saleNumber: { type: "string", description: "Filter by linked order number (e.g. 'ORD-2026-001')." },
        search: { type: "string", description: "Search by tracking number, order number, carrier, or notes." },
        limit: { type: "number", description: "Max records (default: 50, max: 500)." },
        offset: { type: "number", description: "Pagination offset." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "get_shipment",
    description: "Retrieve details of a shipment by Shipment UUID, trackingNumber, or saleNumber.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Shipment UUID, tracking number, or linked saleNumber (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "create_shipment",
    description:
      "Create a shipment tracking entry linked to a sale order (by saleId or saleNumber) and automatically sync the order's fulfillmentStatus.",
    inputSchema: {
      type: "object",
      properties: {
        saleId: { type: "string", description: "Linked Sale UUID (provide saleId or saleNumber)." },
        saleNumber: { type: "string", description: "Linked order number (e.g. 'ORD-2026-001')." },
        trackingNumber: { type: "string", description: "Carrier tracking code (required)." },
        carrier: { type: "string", description: "Carrier name (e.g. 'DHL', 'FedEx', 'UPS', 'USPS', 'Aramex', or custom carrier)." },
        status: { type: "string", description: "Initial status: 'preparing', 'shipped', 'in_transit', or 'delivered'." },
        estimatedDelivery: { type: "string", description: "Optional estimated delivery date (ISO 8601 or YYYY-MM-DD)." },
        notes: { type: "string", description: "Delivery notes." }
      },
      required: ["trackingNumber"]
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_shipment",
    description: "Update a shipment's status ('preparing', 'shipped', 'in_transit', 'delivered'), trackingNumber, carrier, estimatedDelivery, or notes.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Shipment UUID (required)." },
        status: { type: "string", description: "Updated status: 'preparing', 'shipped', 'in_transit', 'delivered'." },
        trackingNumber: { type: "string", description: "Updated tracking number." },
        carrier: { type: "string", description: "Updated carrier name." },
        estimatedDelivery: { type: "string", description: "Updated estimated delivery date (ISO 8601) or empty to clear." },
        notes: { type: "string", description: "Updated shipment notes." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "delete_shipment",
    description: "Delete a shipment tracking record.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Shipment UUID to delete (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "get_carriers",
    description: "Retrieve default and custom shipping carriers configured for the store.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_carriers",
    description: "Update the store's custom shipping carriers list (e.g. local couriers).",
    inputSchema: {
      type: "object",
      properties: {
        carriers: {
          type: "array",
          description: "Complete list of custom carrier names.",
          items: { type: "string" }
        }
      },
      required: ["carriers"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },

  // ============================================================================
  // 7. DOCUMENTS (INVOICES, RECEIPTS & QUOTES)
  // ============================================================================
  {
    name: "list_documents",
    description:
      "List billing documents across all 8 Chirak document types ('receipt', 'invoice', 'tax_invoice', 'commercial_invoice', 'proforma', 'e_invoice', 'credit_note', 'other') and statuses ('created', 'sent', 'completed').",
    inputSchema: {
      type: "object",
      properties: {
        type: {
          type: "string",
          description: "Filter by type: 'receipt', 'invoice', 'tax_invoice', 'commercial_invoice', 'proforma', 'e_invoice', 'credit_note', 'other'."
        },
        status: { type: "string", description: "Filter by status: 'created', 'sent', 'completed'." },
        sale_number: { type: "string", description: "Filter by linked order number (e.g. 'ORD-1004')." },
        sale_id: { type: "string", description: "Filter by linked Sale UUID." },
        search: { type: "string", description: "Search by document number, customer name, or notes." },
        limit: { type: "number", description: "Max documents (default: 50, max: 500)." },
        offset: { type: "number", description: "Pagination offset." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "get_document",
    description: "Fetch full itemized details, VAT/tax breakdown, and customer info of an invoice or receipt by UUID or documentNumber.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Document UUID or Document Number (e.g. '#INV-1001', '#FIS-1540')." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "create_document",
    description:
      "Create and issue a formal invoice, receipt, e-invoice, tax/commercial invoice, proforma quote, or credit note. Automatically links to saleId/saleNumber and marks the order's documentStatus completed.",
    inputSchema: {
      type: "object",
      properties: {
        type: {
          type: "string",
          description:
            "Document type: 'receipt' (default), 'invoice', 'tax_invoice', 'commercial_invoice', 'proforma', 'e_invoice', 'credit_note', 'other'."
        },
        status: { type: "string", description: "Status: 'completed' (default), 'created', 'sent'." },
        sale_id: { type: "string", description: "Optional linked Sale UUID (auto-populates items/customer if items omitted)." },
        sale_number: { type: "string", description: "Optional linked order number (e.g. 'ORD-2026-001')." },
        customer_name: { type: "string", description: "Customer or company title." },
        items: {
          type: "array",
          description: "Itemized lines (optional if linked to an existing sale_id / sale_number).",
          items: {
            type: "object",
            properties: {
              name: { type: "string", description: "Product or service name." },
              quantity: { type: "number", description: "Quantity billed." },
              price: { type: "number", description: "Unit price." },
              unit: { type: "string", description: "Optional unit." }
            },
            required: ["name", "quantity", "price"]
          }
        },
        tax_rate: { type: "number", description: "VAT / Tax percentage rate (e.g. 20 for 20%)." },
        tax_included: { type: "boolean", description: "Whether prices include tax (default: true for receipt, false for invoices)." },
        subtotal: { type: "number", description: "Optional explicit subtotal." },
        grand_total: { type: "number", description: "Optional explicit grand total." },
        currency: { type: "string", description: "ISO currency code (defaults to store's active currency)." },
        issue_date: { type: "string", description: "Optional issue date (ISO 8601)." },
        notes: { type: "string", description: "Document notes, payment terms, or bank reference." }
      }
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_document",
    description: "Update an existing billing document's status ('created', 'sent', 'completed'), type, tax rate, items, customer name, or notes.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Document UUID (required)." },
        type: { type: "string", description: "Updated document type." },
        status: { type: "string", description: "Updated status: 'created', 'sent', 'completed'." },
        customer_name: { type: "string", description: "Updated customer name." },
        tax_rate: { type: "number", description: "Updated tax percentage rate." },
        tax_included: { type: "boolean", description: "Updated taxIncluded flag." },
        amount: { type: "number", description: "Updated base amount." },
        currency: { type: "string", description: "Updated ISO currency code." },
        notes: { type: "string", description: "Updated notes." },
        items: {
          type: "array",
          description: "Updated line items.",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              quantity: { type: "number" },
              price: { type: "number" }
            },
            required: ["name", "quantity", "price"]
          }
        }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "delete_document",
    description: "Permanently delete a billing document from Chirak.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Document UUID to delete (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "export_document_text",
    description: "Render a formatted ASCII thermal receipt / invoice ticket layout ready for chat display, WhatsApp sharing, or printing.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Document UUID or Document Number (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },

  // ============================================================================
  // 8. ANALYTICS & FINANCIAL REPORTS
  // ============================================================================
  {
    name: "get_sales_report",
    description:
      "Retrieve comprehensive financial & inventory analytics matching Chirak iOS/Web: gross revenue, VAT/tax (excluding proformas), net revenue, COGS cost, net profit, average order value, top-selling products, channel breakdown, inventory cost/retail value, low-stock alerts, and new storefront leads.",
    inputSchema: {
      type: "object",
      properties: {
        period: {
          type: "string",
          enum: ["today", "this_week", "this_month", "all_time"],
          description: "Report period (default: 'today'). Ignored if startDate is provided."
        },
        startDate: { type: "string", description: "Optional custom start date (YYYY-MM-DD or ISO 8601)." },
        endDate: { type: "string", description: "Optional custom end date (YYYY-MM-DD or ISO 8601)." },
        currency: { type: "string", description: "Optional reporting currency override (defaults to store's active currency)." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },

  // ============================================================================
  // 9. BUSINESS PROFILE & STOREFRONT 2.0 CONTROL
  // ============================================================================
  {
    name: "get_business_profile",
    description:
      "Retrieve the store's business profile, active default currency, tax ID/office details, bank IBAN/SWIFT details, invoice footer note, and logo URL.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_business_profile",
    description:
      "Update the store's business profile, active currency (23 currencies supported), tax ID/office, registration number, phone, address, bank IBAN/SWIFT, or invoice footer note.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Business / store name." },
        currency: { type: "string", description: "Default store ISO currency code (e.g. 'TRY', 'USD', 'EUR', 'GBP', 'ALL')." },
        phone: { type: "string", description: "Business contact phone." },
        address: { type: "string", description: "Business physical/billing address." },
        taxId: { type: "string", description: "Tax ID / VAT / VKN / EIN number." },
        taxIdType: { type: "string", description: "Tax ID label (e.g. 'Tax ID', 'VKN', 'TCKN', 'VAT', 'EIN')." },
        taxOffice: { type: "string", description: "Tax office name." },
        registrationNumber: { type: "string", description: "Trade/chamber registration number." },
        bankName: { type: "string", description: "Bank name for invoice wire instructions." },
        iban: { type: "string", description: "Bank IBAN or account number." },
        swiftBic: { type: "string", description: "SWIFT / BIC code." },
        invoiceFooterNote: { type: "string", description: "Default footer note printed on invoices and receipts." }
      }
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "upload_business_logo",
    description: "Upload or replace the store's business logo from a local filePath, remote imageUrl, or imageBase64 (optimized to max 512px).",
    inputSchema: {
      type: "object",
      properties: {
        filePath: { type: "string", description: "Local filesystem path to the logo image." },
        imageUrl: { type: "string", description: "Remote HTTP/HTTPS logo image URL." },
        imageBase64: { type: "string", description: "Base64-encoded logo image." }
      }
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "delete_business_logo",
    description: "Remove the store's business logo from Firebase Storage and business profile.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "get_storefront",
    description:
      "Retrieve Storefront 2.0 configuration, live public URL (https://chirak.app/sites/:slug), publish version, unpublished-changes status, selected catalog products, price-mode rules, visitor analytics, and incoming lead counts.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_storefront",
    description:
      "Configure or update Storefront 2.0 draft settings: storeName, initial slug, bio, SEO title/description, language (12 languages), theme ('light'/'dark'/'system'), colorPalette ('onyx'/'emerald'/'sapphire'/'burgundy'/'amber'/'titanium'), WhatsApp/contact settings, search indexing, and catalog product selections / featured / 'show' vs 'ask' price overrides. Follow up with publish_storefront to push changes live.",
    inputSchema: {
      type: "object",
      properties: {
        storeName: { type: "string", description: "Public storefront display name." },
        slug: { type: "string", description: "Initial URL slug (3-40 lowercase letters, numbers, hyphens). For already-published stores, use change_storefront_slug." },
        bio: { type: "string", description: "Short store bio / tagline." },
        title: { type: "string", description: "SEO page title." },
        description: { type: "string", description: "SEO meta description." },
        language: { type: "string", description: "Default storefront language: 'tr', 'en', 'de', 'fr', 'es', 'it', 'ru', 'zh', 'ja', 'ko', 'sq', 'vi'." },
        theme: { type: "string", enum: ["light", "dark", "system"], description: "Theme mode." },
        colorPalette: {
          type: "string",
          enum: ["onyx", "emerald", "sapphire", "burgundy", "amber", "titanium"],
          description: "Storefront accent color palette."
        },
        maintenanceNote: { type: "string", description: "Custom message shown when storefront is in maintenance mode." },
        acceptAgreement: {
          type: "boolean",
          description: "Set true when initializing a new storefront once the merchant accepts the Chirak Store Owner Agreement."
        },
        selectAllActiveProducts: {
          type: "boolean",
          description: "If true, automatically selects all active in-stock products for the storefront catalog."
        },
        addProductIds: {
          type: "array",
          description: "Product UUIDs to add to the storefront catalog selection.",
          items: { type: "string" }
        },
        removeProductIds: {
          type: "array",
          description: "Product UUIDs to remove from the storefront catalog selection.",
          items: { type: "string" }
        },
        contact: {
          type: "object",
          description: "Public contact & WhatsApp inquiry settings.",
          properties: {
            phone: { type: "string", description: "WhatsApp / phone number with country code (e.g. '+905551234567')." },
            email: { type: "string", description: "Public contact email." },
            showEmail: { type: "boolean", description: "Whether to display email publicly on storefront." },
            addressLevel: { type: "string", enum: ["full", "city_district", "hidden"], description: "Address privacy level." },
            instagram: { type: "string", description: "Instagram username." }
          }
        },
        privacy: {
          type: "object",
          properties: {
            searchEngineIndex: { type: "boolean", description: "Allow Google/search indexing." },
            catalogFeedEnabled: { type: "boolean", description: "Enable public catalog JSON feed." }
          }
        },
        catalogSettings: {
          type: "object",
          properties: {
            defaultPriceMode: { type: "string", enum: ["show", "ask"], description: "Default price display ('show' price or 'ask' for quote)." },
            selectedProductIds: {
              type: "array",
              description: "Explicit list of selected Product UUIDs to display on storefront.",
              items: { type: "string" }
            },
            categoryRules: {
              type: "object",
              description: "Map of categoryName -> 'show' | 'ask' (or null to remove rule)."
            },
            productOverrides: {
              type: "object",
              description: "Map of ProductUUID -> { priceMode?: 'show'|'ask', isFeatured?: boolean, sortOrder?: number } (or null to clear)."
            }
          }
        }
      }
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "publish_storefront",
    description:
      "Publish current Storefront 2.0 draft configuration and selected in-stock products live to https://chirak.app/sites/:slug (optimizes WebP images and strips private cost/stock fields).",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "toggle_storefront_status",
    description:
      "Instantly switch the live online storefront between 'active' (live), 'maintenance' (shows maintenanceNote), and 'paused' without losing draft settings.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["active", "maintenance", "paused"],
          description: "Target storefront status (if omitted, toggles between active and maintenance)."
        },
        maintenanceNote: { type: "string", description: "Optional visitor-facing maintenance message." }
      }
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "change_storefront_slug",
    description:
      "Change the public URL slug of an already-published storefront while automatically preserving a 90-day HTTP 301 redirect from the old slug.",
    inputSchema: {
      type: "object",
      properties: {
        newSlug: { type: "string", description: "New URL slug (3-40 lowercase alphanumeric characters and hyphens)." }
      },
      required: ["newSlug"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "rollback_storefront",
    description: "Revert the live storefront to a previously published version number (from versionHistory).",
    inputSchema: {
      type: "object",
      properties: {
        targetVersion: { type: "number", description: "Target published version integer to activate (required)." }
      },
      required: ["targetVersion"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "list_storefront_leads",
    description:
      "List incoming customer inquiries and multi-item cart requests submitted via the online Storefront (WhatsApp clicks & web forms).",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["new", "contacted", "converted_to_sale", "cancelled"], description: "Filter by lead status." },
        channel: { type: "string", enum: ["whatsapp_click", "web_form"], description: "Filter by lead channel." },
        isCart: { type: "boolean", description: "If true, returns only multi-item cart inquiries." },
        search: { type: "string", description: "Search by customer name/phone, product name, or note." },
        limit: { type: "number", description: "Max leads to return (default: 50)." },
        offset: { type: "number", description: "Pagination offset." }
      }
    },
    annotations: { readOnlyHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "update_storefront_lead",
    description: "Update the status of a Storefront inquiry/cart lead ('new', 'contacted', 'converted_to_sale', 'cancelled').",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Storefront Lead ID (required)." },
        status: {
          type: "string",
          enum: ["new", "contacted", "converted_to_sale", "cancelled"],
          description: "Updated lead status (required)."
        }
      },
      required: ["id", "status"]
    },
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "convert_storefront_lead_to_sale",
    description:
      "Convert a single-product or multi-item Storefront cart inquiry into a Sale order in one atomic step (deducting stock, matching/creating customer record, and marking the lead converted_to_sale).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Storefront Lead ID to convert (required)." },
        paymentStatus: { type: "string", description: "Payment status for created sale: 'paid' (default), 'unpaid', 'partial'." },
        fulfillmentStatus: { type: "string", description: "Fulfillment status: 'pending' (default), 'shipping', 'delivered'." },
        discount: { type: "number", description: "Optional order discount amount." },
        totalAmount: { type: "number", description: "Optional manual final total override." },
        deductStock: { type: "boolean", description: "Deduct stock from inventory (default: true)." },
        saveCustomer: { type: "boolean", description: "Save customer to directory if new (default: true)." },
        notes: { type: "string", description: "Optional order notes." },
        items: {
          type: "array",
          description: "Optional adjusted items/quantities/unitPrices override before converting.",
          items: {
            type: "object",
            properties: {
              productId: { type: "string" },
              productName: { type: "string" },
              productSku: { type: "string" },
              quantity: { type: "number" },
              unitPrice: { type: "number" }
            },
            required: ["quantity"]
          }
        }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, idempotentHint: false, destructiveHint: false },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  {
    name: "delete_storefront_lead",
    description: "Permanently delete a Storefront inquiry/cart lead.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Storefront Lead ID to delete (required)." }
      },
      required: ["id"]
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
    outputSchema: STD_OUTPUT_SCHEMA
  },
  ...TOOLS_V22
];
