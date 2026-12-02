export type ProductCategory =
  | 'Water Purifiers'
  | 'RO Systems'
  | 'UV Purifiers'
  | 'Filters'
  | 'Water Pumps'
  | 'Accessories'
  | string;

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  dealerPrice?: number;
  minBulkQty?: number;
  category: ProductCategory;
  image: string;
  rating: number;
  stock: number;
  isFeatured?: boolean;
  isLatest?: boolean;
  capacity?: string;
  warranty?: string;
}

export type OrderStatus =
  | 'Order Placed'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type DealerOrderStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface ShippingAddress {
  fullName: string;
  mobile: string;
  email: string;
  houseNo: string;
  street: string;
  landmark?: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  country: string;
  latitude?: number;
  longitude?: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  category: string;
  image: string;
  price: number;
  quantity: number;
}

export interface CustomerOrder {
  id: string;
  orderId: string;
  userId: string;
  customerName: string;
  mobile: string;
  email: string;
  address: ShippingAddress;
  items: OrderItem[];
  subtotal: number;
  gst: number;
  deliveryCharge: number;
  grandTotal: number;
  paymentStatus: 'Paid' | 'Pending' | 'Failed';
  deliveryStatus: OrderStatus;
  transactionId: string;
  estimatedDelivery: string;
  createdAt: string;
}

export interface DealerOrderItem {
  productId: string;
  name: string;
  category: string;
  image: string;
  customerPrice: number;
  dealerPrice: number;
  quantity: number;
  minQuantity: number;
}

export interface DealerOrder {
  id: string;
  orderId: string;
  dealerId: string;
  userId: string;
  dealerName: string;
  companyName: string;
  gstNumber: string;
  phone: string;
  email: string;
  address: string;
  items: DealerOrderItem[];
  subtotal: number;
  gst: number;
  deliveryCharge: number;
  grandTotal: number;
  status: DealerOrderStatus;
  createdAt: string;
  updatedAt: string;
}

export type DealerStatus = 'Pending' | 'Approved' | 'Rejected' | 'Suspended';

export interface DealerRecord {
  id: string;
  dealerId: string;
  userId: string;
  ownerName: string;
  businessName: string;
  gstin: string;
  mobile: string;
  email: string;
  address?: string;
  city: string;
  district: string;
  state: string;
  pinCodes: string;
  status: DealerStatus;
  totalOrdersHandled?: number;
  earningsInr?: number;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfile {
  uid: string;
  email: string;
  displayName: string;
  role?: 'customer' | 'dealer' | 'admin';
  phoneNumber?: string;
  address?: string;
  savedAddresses?: ShippingAddress[];
  createdAt?: string;
}

export type ServiceRequestStatus =
  | 'Pending'
  | 'Scheduled'
  | 'Assigned'
  | 'In Progress'
  | 'Completed';

export interface ServiceRequest {
  id: string;
  requestNumber: string;
  userId: string;
  customerName: string;
  mobile: string;
  address: string;
  preferredDate: string;
  productName: string;
  problemDescription: string;
  status: ServiceRequestStatus;
  assignedTechnician?: string;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  channels: ('PUSH' | 'EMAIL' | 'SMS')[];
  category: string;
  recipientEmail?: string;
  recipientMobile?: string;
  read: boolean;
  createdAt: string;
}
