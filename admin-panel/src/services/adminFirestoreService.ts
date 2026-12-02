import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import {
  CustomerOrder,
  CustomerProfile,
  DealerOrder,
  DealerOrderStatus,
  DealerRecord,
  DealerStatus,
  NotificationRecord,
  OrderStatus,
  Product,
  ServiceRequest,
  ServiceRequestStatus,
} from '../types';
import { getDefaultDealerPrice } from '../utils/formatters';

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export async function dispatchAdminNotification(params: {
  userId: string;
  title: string;
  message: string;
  category: string;
  recipientEmail?: string;
  recipientMobile?: string;
  channels?: ('PUSH' | 'EMAIL' | 'SMS')[];
}): Promise<void> {
  const createdAt = new Date().toISOString();
  const id = `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const channels = params.channels ?? ['PUSH', 'EMAIL', 'SMS'];

  await setDoc(
    doc(db, 'notifications', id),
    stripUndefined({
      id,
      userId: params.userId,
      title: params.title,
      message: params.message,
      channels,
      category: params.category,
      recipientEmail: params.recipientEmail,
      recipientMobile: params.recipientMobile,
      read: false,
      createdAt,
    })
  );

  if (channels.includes('EMAIL') && params.recipientEmail) {
    await setDoc(doc(db, 'email_logs', `email-${id}`), {
      id: `email-${id}`,
      userId: params.userId,
      to: params.recipientEmail,
      subject: `[AquaPure] ${params.title}`,
      body: params.message,
      status: 'Queued',
      createdAt,
    });
  }

  if (channels.includes('SMS') && params.recipientMobile) {
    await setDoc(doc(db, 'sms_logs', `sms-${id}`), {
      id: `sms-${id}`,
      userId: params.userId,
      to: params.recipientMobile,
      body: `AquaPure: ${params.title} - ${params.message}`,
      status: 'Queued',
      createdAt,
    });
  }
}

// ================= PRODUCTS =================
export async function fetchProducts(): Promise<Product[]> {
  const snap = await getDocs(collection(db, 'products'));
  return snap.docs
    .map((d) => {
      const data = d.data() as Omit<Product, 'id'>;
      return {
        ...data,
        id: d.id,
        dealerPrice: data.dealerPrice ?? getDefaultDealerPrice(data.price),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

export async function upsertProduct(product: Product): Promise<void> {
  await setDoc(
    doc(db, 'products', product.id),
    stripUndefined({
      ...product,
      dealerPrice: product.dealerPrice ?? getDefaultDealerPrice(product.price),
    }),
    { merge: true }
  );
}

export async function deleteProduct(productId: string): Promise<void> {
  await deleteDoc(doc(db, 'products', productId));
}

export async function seedProductsToFirestore(products: Product[]): Promise<number> {
  const batch = writeBatch(db);
  products.forEach((p) => {
    batch.set(
      doc(db, 'products', p.id),
      stripUndefined({
        ...p,
        dealerPrice: p.dealerPrice ?? getDefaultDealerPrice(p.price),
      }),
      { merge: true }
    );
  });
  await batch.commit();
  return products.length;
}

export async function uploadProductImage(file: File, productId: string): Promise<string> {
  try {
    const storageRef = ref(storage, `products/${productId}-${Date.now()}-${file.name}`);
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  } catch {
    // Fallback to optimized resized Data URL if Firebase Storage bucket isn't enabled yet
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read selected image file.'));
      reader.readAsDataURL(file);
    });
  }
}

export async function fetchCategories(): Promise<string[]> {
  const snap = await getDocs(collection(db, 'categories'));
  if (snap.empty) {
    return [
      'Water Purifiers',
      'RO Systems',
      'UV Purifiers',
      'Filters',
      'Water Pumps',
      'Accessories',
    ];
  }
  return snap.docs.map((d) => String((d.data() as { name: string }).name || d.id));
}

export async function saveCategory(name: string): Promise<void> {
  const clean = name.trim();
  if (!clean) return;
  const id = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  await setDoc(doc(db, 'categories', id), { id, name: clean }, { merge: true });
}

export async function removeCategory(name: string): Promise<void> {
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  await deleteDoc(doc(db, 'categories', id));
}

// ================= ORDERS =================
export async function fetchCustomerOrders(): Promise<CustomerOrder[]> {
  const snap = await getDocs(collection(db, 'orders'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<CustomerOrder, 'id'>), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateCustomerOrderStatus(
  order: CustomerOrder,
  deliveryStatus: OrderStatus
): Promise<void> {
  await setDoc(
    doc(db, 'orders', order.id),
    { deliveryStatus },
    { merge: true }
  );
  await dispatchAdminNotification({
    userId: order.userId,
    title: `Order ${order.orderId} is ${deliveryStatus}`,
    message: `Your AquaPure order (${order.items.length} items) status changed to ${deliveryStatus}.`,
    category: 'order',
    recipientEmail: order.email,
    recipientMobile: order.mobile,
  });
}

export async function fetchDealerOrders(): Promise<DealerOrder[]> {
  const snap = await getDocs(collection(db, 'dealer_orders'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<DealerOrder, 'id'>), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function subscribeToCustomerOrders(
  onUpdate: (orders: CustomerOrder[]) => void
): () => void {
  return onSnapshot(collection(db, 'orders'), (snap) => {
    const list = snap.docs
      .map((d) => ({ ...(d.data() as Omit<CustomerOrder, 'id'>), id: d.id }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    onUpdate(list);
  });
}

export function subscribeToDealerOrders(
  onUpdate: (orders: DealerOrder[]) => void
): () => void {
  return onSnapshot(collection(db, 'dealer_orders'), (snap) => {
    const list = snap.docs
      .map((d) => ({ ...(d.data() as Omit<DealerOrder, 'id'>), id: d.id }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    onUpdate(list);
  });
}

export async function updateDealerOrderStatus(
  order: DealerOrder,
  status: DealerOrderStatus
): Promise<void> {
  await setDoc(
    doc(db, 'dealer_orders', order.id),
    { status, updatedAt: new Date().toISOString() },
    { merge: true }
  );
  await dispatchAdminNotification({
    userId: order.userId,
    title: `Bulk Order ${order.orderId} is ${status}`,
    message: `Wholesale order for ${order.companyName} is now ${status}.`,
    category: 'dealer',
    recipientEmail: order.email,
    recipientMobile: order.phone,
  });
}

// ================= DEALERS =================
export async function fetchDealers(): Promise<DealerRecord[]> {
  const snap = await getDocs(collection(db, 'dealers'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<DealerRecord, 'id'>), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateDealerApprovalStatus(
  dealer: DealerRecord,
  status: DealerStatus,
  adminNotes?: string
): Promise<void> {
  await setDoc(
    doc(db, 'dealers', dealer.id),
    stripUndefined({
      status,
      adminNotes,
      updatedAt: new Date().toISOString(),
    }),
    { merge: true }
  );

  await dispatchAdminNotification({
    userId: dealer.userId,
    title: `Dealer Account ${status}: ${dealer.businessName}`,
    message:
      status === 'Approved'
        ? `Your AquaPure wholesale dealer account (${dealer.dealerId}) is Approved! You can now place bulk orders.`
        : `Your dealer account (${dealer.dealerId}) status is now ${status}. ${
            adminNotes ?? ''
          }`,
    category: 'dealer',
    recipientEmail: dealer.email,
    recipientMobile: dealer.mobile,
  });
}

// ================= CUSTOMERS =================
export async function fetchCustomers(): Promise<CustomerProfile[]> {
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<CustomerProfile, 'uid'>), uid: d.id }))
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

// ================= SERVICE REQUESTS =================
export async function fetchServiceRequests(): Promise<ServiceRequest[]> {
  const snap = await getDocs(collection(db, 'service_requests'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<ServiceRequest, 'id'>), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateServiceRequest(
  req: ServiceRequest,
  status: ServiceRequestStatus,
  assignedTechnician?: string
): Promise<void> {
  await setDoc(
    doc(db, 'service_requests', req.id),
    stripUndefined({
      status,
      ...(assignedTechnician?.trim()
        ? { assignedTechnician: assignedTechnician.trim() }
        : {}),
    }),
    { merge: true }
  );

  await dispatchAdminNotification({
    userId: req.userId,
    title: `Service Request ${req.requestNumber}: ${status}`,
    message: `Service booking for ${req.productName} (${req.preferredDate}) updated to ${status}${
      assignedTechnician ? ` • Technician: ${assignedTechnician}` : ''
    }.`,
    category: 'service',
    recipientMobile: req.mobile,
    channels: ['PUSH', 'SMS'],
  });
}

// ================= NOTIFICATIONS =================
export async function fetchNotifications(): Promise<NotificationRecord[]> {
  const snap = await getDocs(collection(db, 'notifications'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<NotificationRecord, 'id'>), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
