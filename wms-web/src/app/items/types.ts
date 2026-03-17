export interface ApiItemDto {
  id: number;
  
  // SECTION 1 — IDENTIFICATION
  sku: string;
  oemPartNumbers: string[];
  productName: string;
  crossReferenceTokens: string;
  category: string;
  model: string;

  // SECTION 2 — PRODUCT DETAILS
  description: string;
  brand: string;
  condition: string;
  warranty: string;
  unitOfMeasure: string;
  imageUrls: string[];

  // SECTION 3 — VEHICLE FITMENT
  vehicleFitments: VehicleFitmentDto[];

  // SECTION 4 — PRICING
  msrp: number;
  salePrice: number;
  cost: number;
  discountTiers: BulkPricingTierDto[];

  // SECTION 5 — STOCK & WAREHOUSE
  quantityOnHand: number;
  binLocation: string;
  reorderPoint: number;
  reorderQuantity: number;
  requiresLot: boolean;
  requiresSerial: boolean;
  barcodes: string[];

  // SECTION 6 — FINANCIAL & ACCOUNTING
  taxCode: string;
  assetAccountId: string;
  cogsAccountId: string;

  // SECTION 7 — SUPPLIER & PROCUREMENT
  supplierId: number | null;
  supplierPartNumber: string;
  leadTimeDays: number;
  minimumOrderQuantity: number;

  // SECTION 8 — SHIPMENT TRACKING & COMPLIANCE
  weightGrams: number;
  widthCm: number;
  lengthCm: number;
  heightCm: number;
  countryOfOrigin: string;
  hsTariffCode: string;
  hazmatClass: string;

  // SECTION 9 — INTERNAL NOTES
  notes: string;

  // SYSTEM FIELDS
  isActive: boolean;
  productStatus: string;
  availableQuantity: number;
}

export interface VehicleFitmentDto {
  id?: number;
  brand: string;
  model: string;
  variant: string;
  yearStart: number;
  yearEnd: number;
}

export interface BulkPricingTierDto {
  id?: number;
  minQuantity: number;
  discountPercentage: number;
}
