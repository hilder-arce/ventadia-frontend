export interface SaleItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  items: SaleItem[];
  total: number;
  soldBy?: string;
  soldAt: string;
  createdAt?: string;
}

export interface CreateSaleRequest {
  items: { productId: string; quantity: number }[];
}

export interface TopProduct {
  productId?: string;
  name: string;
  quantitySold: number;
  revenue: number;
}

export interface DailyReport {
  date: string;
  totalSold: number;
  salesCount: number;
  topProducts: TopProduct[];
  sales: Sale[];
}
