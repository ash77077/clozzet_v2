export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone?: string;
  jobTitle?: string;
  department?: string;
  employeeId?: string;
  company?: Company;
  createdAt: Date;
  lastLogin?: Date;
  isActive: boolean;
}

export interface Company {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  industry: string;
  size: CompanySize;
  website?: string;
  createdAt: Date;
  isActive: boolean;
  totalEmployees: number;
  totalOrders: number;
  totalOrderValue: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  companyId: string;
  status: OrderStatus;
  items: OrderItem[];
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
  deliveryDate?: Date;
  notes?: string;
  user?: User;
  company?: Company;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productType: ProductType;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  customization?: {
    design?: string;
    embroidery?: boolean;
    printing?: boolean;
    colors: string[];
    sizes: ProductSize[];
  };
}

export interface DashboardStats {
  totalUsers: number;
  totalCompanies: number;
  totalOrders: number;
  totalRevenue: number;
  activeUsers: number;
  recentRegistrations: number;
  completedOrders: number;
  monthlyGrowth: number;
}

export interface UserDashboardData {
  user: User;
  recentOrders: Order[];
  totalOrders: number;
  totalSpent: number;
  pendingOrders: number;
  stats: {
    thisMonth: {
      orders: number;
      spent: number;
    };
    lastMonth: {
      orders: number;
      spent: number;
    };
  };
}

export interface AdminDashboardData {
  stats: DashboardStats;
  recentUsers: User[];
  recentCompanies: Company[];
  recentOrders: Order[];
  topCompanies: Company[];
  userActivity: { date: string; registrations: number }[];
  monthlyOrderData: { month: string; orders: number; revenue: number }[];
}

export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  USER = 'user',
  CUSTOMER = 'customer',
  BUSINESS_USER = 'business_user'
}

export enum CompanySize {
  ONE_TO_TEN = '1-10',
  ELEVEN_TO_FIFTY = '11-50',
  FIFTY_ONE_TO_TWO_HUNDRED = '51-200',
  TWO_HUNDRED_ONE_TO_FIVE_HUNDRED = '201-500',
  FIVE_HUNDRED_ONE_TO_THOUSAND = '501-1000',
  THOUSAND_PLUS = '1000+'
}

export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  IN_PROGRESS = 'in_progress',
  READY_FOR_DELIVERY = 'ready_for_delivery',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  RETURNED = 'returned'
}

export enum ProductType {
  TSHIRT = 'tshirt',
  POLO = 'polo',
  HOODIE = 'hoodie',
  CAP = 'cap',
  JACKET = 'jacket',
  PROMOTIONAL = 'promotional'
}

export enum ProductSize {
  XS = 'xs',
  S = 's',
  M = 'm',
  L = 'l',
  XL = 'xl',
  "2XL" = '2xl',
  "3XL" = '3xl',
  "4XL" = '4xl'
}

export interface ProductDetails {
  _id?: string;
  id?: string;
  orderNumber: string;
  companyName?: string;
  clientName: string;
  salesPerson: string;
  deadline: string;
  quantity: number;
  priority: string;
  clothType: string;
  textileType: string;
  fabricWeight?: number;
  colors?: string[];
  customColorDetails?: string;
  sizeQuantities?: { [size: string]: number };
  designMethod?: string;
  logoPosition?: string;
  logoSize?: string;
  logoFiles?: string[];
  designFiles?: string[];
  referenceImages?: string[];
  neckStyle?: string;
  sleeveType?: string;
  fit?: string;
  hoodieStyle?: string;
  pocketType?: string;
  zipperType?: string;
  collarStyle?: string;
  buttonCount?: string;
  placketStyle?: string;
  bagStyle?: string;
  handleType?: string;
  bagDimensions?: string;
  reinforcement?: string;
  capStyle?: string;
  visorType?: string;
  closure?: string;
  apronStyle?: string;
  neckStrap?: string;
  waistTie?: string;
  pocketDetails?: string;
  specialInstructions?: string;
  packagingRequirements?: string;
  shippingAddress?: string;
  manufacturingStatus?: string;
  manufacturingNotes?: ManufacturingNote[];

  // Multi-product support
  products?: Array<{
    clothType: string;
    textileType?: string;
    designMethod?: string;
    colors?: string;
    customColorDetails?: string;
    logoPosition?: string;
    logoSize?: string;
    comments?: string;
    costPricePerUnit?: number;
    sellingPricePerUnit?: number;
    adultSellingPricePerUnit?: number;
    childrenSellingPricePerUnit?: number;
    expenses?: Array<{
      name: string;
      quantity: number;
      unit: string;
      pricePerUnit: number;
    }>;
    sizes?: {
      xs?: { men?: number; women?: number; uni?: number };
      s?: { men?: number; women?: number; uni?: number };
      m?: { men?: number; women?: number; uni?: number };
      l?: { men?: number; women?: number; uni?: number };
      xl?: { men?: number; women?: number; uni?: number };
      xxl?: { men?: number; women?: number; uni?: number };
      xxxl?: { men?: number; women?: number; uni?: number };
      xxxxl?: { men?: number; women?: number; uni?: number };
      s1_2?: { men?: number; women?: number; uni?: number };
      s3_4?: { men?: number; women?: number; uni?: number };
      s5_6?: { men?: number; women?: number; uni?: number };
      s7_8?: { men?: number; women?: number; uni?: number };
      s9_10?: { men?: number; women?: number; uni?: number };
      s11_12?: { men?: number; women?: number; uni?: number };
      s13_14?: { men?: number; women?: number; uni?: number };
      s15_16?: { men?: number; women?: number; uni?: number };
      [key: string]: { men?: number; women?: number; uni?: number } | undefined;
    };
  }>;

  // Payment tracking
  paymentStatus?: 'not_paid' | 'deposit' | 'partial' | 'paid';
  paidAmount?: number;
  expectedRevenue?: number;

  // CRM linkage
  customerId?: string;
  salesPersonId?: string;
  dealId?: string;
  quoteId?: string;
  quoteNumber?: string;

  // Legacy compatibility properties
  status?: OrderStatus;
  totalAmount?: number;
  printingMethod?: string; // Legacy field for backward compatibility
  user?: User;
  company?: Company;

  createdAt?: string | Date;
  updatedAt?: string | Date;
  startDate?: string | Date;
}

export interface ManufacturingNote {
  date: string | Date;
  author: string;
  content: string;
}

export enum ManufacturingStatus {
  PENDING = 'pending',
  WAITING_FOR_INFO = 'waiting_for_info',
  IN_PROGRESS = 'in_progress',
  PRINTING = 'printing',
  QUALITY_CHECK = 'quality_check',
  PACKAGING = 'packaging',
  DONE = 'done',
  ON_HOLD = 'on_hold'
}
