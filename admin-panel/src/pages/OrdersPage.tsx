import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { Visibility as ViewIcon } from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchCustomerOrders,
  fetchDealerOrders,
  subscribeToCustomerOrders,
  subscribeToDealerOrders,
  updateCustomerOrderStatus,
  updateDealerOrderStatus,
} from '../services/adminFirestoreService';
import {
  CustomerOrder,
  DealerOrder,
  DealerOrderStatus,
  OrderStatus,
} from '../types';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const CUSTOMER_STATUSES: OrderStatus[] = [
  'Order Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const DEALER_STATUSES: DealerOrderStatus[] = [
  'Pending',
  'Approved',
  'Rejected',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const OrdersPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'customer' | 'dealer'>('customer');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedDealerOrder, setSelectedDealerOrder] = useState<DealerOrder | null>(
    null
  );
  const [notice, setNotice] = useState<string | null>(null);

  const { data: customerOrders = [], isLoading: loadingCustomer } = useQuery({
    queryKey: ['customer-orders'],
    queryFn: fetchCustomerOrders,
  });

  const { data: dealerOrders = [], isLoading: loadingDealer } = useQuery({
    queryKey: ['dealer-orders'],
    queryFn: fetchDealerOrders,
  });

  useEffect(() => {
    const u1 = subscribeToCustomerOrders((list) =>
      queryClient.setQueryData(['customer-orders'], list)
    );
    const u2 = subscribeToDealerOrders((list) =>
      queryClient.setQueryData(['dealer-orders'], list)
    );
    return () => {
      u1();
      u2();
    };
  }, [queryClient]);

  const updateCustomerMutation = useMutation({
    mutationFn: ({ order, status }: { order: CustomerOrder; status: OrderStatus }) =>
      updateCustomerOrderStatus(order, status),
    onSuccess: (_, vars) => {
      setNotice(
        `Customer order ${vars.order.orderId} updated to ${vars.status} & notification sent.`
      );
      void queryClient.invalidateQueries({ queryKey: ['customer-orders'] });
    },
  });

  const updateDealerMutation = useMutation({
    mutationFn: ({ order, status }: { order: DealerOrder; status: DealerOrderStatus }) =>
      updateDealerOrderStatus(order, status),
    onSuccess: (_, vars) => {
      setNotice(
        `Dealer bulk order ${vars.order.orderId} updated to ${vars.status} & notification sent.`
      );
      setSelectedDealerOrder((prev) =>
        prev && prev.id === vars.order.id ? { ...prev, status: vars.status } : prev
      );
      void queryClient.invalidateQueries({ queryKey: ['dealer-orders'] });
    },
  });

  const filteredCustomer = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customerOrders.filter((o) => {
      if (statusFilter !== 'All' && o.deliveryStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.mobile.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q)
      );
    });
  }, [customerOrders, search, statusFilter]);

  const filteredDealer = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dealerOrders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.companyName.toLowerCase().includes(q) ||
        o.dealerName.toLowerCase().includes(q) ||
        o.gstNumber.toLowerCase().includes(q)
      );
    });
  }, [dealerOrders, search, statusFilter]);

  const activeStatuses = tab === 'customer' ? CUSTOMER_STATUSES : DEALER_STATUSES;

  return (
    <Box display="grid" gap={2.5}>
      {notice ? (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      ) : null}

      <Card>
        <CardContent>
          <Tabs
            value={tab}
            onChange={(_, v) => {
              setTab(v);
              setStatusFilter('All');
            }}
            sx={{ mb: 2 }}
          >
            <Tab label={`Customer Orders (${customerOrders.length})`} value="customer" />
            <Tab label={`Dealer Bulk Orders (${dealerOrders.length})`} value="dealer" />
          </Tabs>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} mb={2.5}>
            <TextField
              size="small"
              placeholder="Search by Order ID, name, mobile, GST..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: 280 }}
            />
            <TextField
              select
              size="small"
              label="Filter Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="All">All Statuses</MenuItem>
              {activeStatuses.map((st) => (
                <MenuItem key={st} value={st}>
                  {st}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          {(tab === 'customer' && loadingCustomer) ||
          (tab === 'dealer' && loadingDealer) ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress />
            </Box>
          ) : tab === 'customer' ? (
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Order ID</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Address</TableCell>
                    <TableCell>Total (incl. 18% GST)</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell>Update Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredCustomer.map((order) => (
                    <TableRow key={order.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{order.orderId}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {order.customerName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {order.mobile} • {order.email}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption">
                          {order.address.city}, {order.address.state} -{' '}
                          {order.address.pinCode}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>
                        {formatCurrency(order.grandTotal)}
                      </TableCell>
                      <TableCell>{formatDateTime(order.createdAt)}</TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          value={order.deliveryStatus}
                          onChange={(e) =>
                            updateCustomerMutation.mutate({
                              order,
                              status: e.target.value as OrderStatus,
                            })
                          }
                          sx={{ minWidth: 155 }}
                        >
                          {CUSTOMER_STATUSES.map((st) => (
                            <MenuItem key={st} value={st}>
                              {st}
                            </MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Bulk Order ID</TableCell>
                    <TableCell>Dealer / Company</TableCell>
                    <TableCell>Units</TableCell>
                    <TableCell>Wholesale Total</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredDealer.map((order) => (
                    <TableRow key={order.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{order.orderId}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {order.companyName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {order.dealerName} • GST: {order.gstNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={`${order.items.reduce((s, i) => s + i.quantity, 0)} units`}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>
                        {formatCurrency(order.grandTotal)}
                      </TableCell>
                      <TableCell>{formatDateTime(order.createdAt)}</TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          value={order.status}
                          onChange={(e) =>
                            updateDealerMutation.mutate({
                              order,
                              status: e.target.value as DealerOrderStatus,
                            })
                          }
                          sx={{ minWidth: 145 }}
                        >
                          {DEALER_STATUSES.map((st) => (
                            <MenuItem key={st} value={st}>
                              {st}
                            </MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<ViewIcon />}
                          onClick={() => setSelectedDealerOrder(order)}
                        >
                          View Order
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Dealer Bulk Order Detail & Quick Actions Modal */}
      <Dialog
        open={Boolean(selectedDealerOrder)}
        onClose={() => setSelectedDealerOrder(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle fontWeight={800}>
          Dealer Bulk Order — {selectedDealerOrder?.orderId}
        </DialogTitle>
        <DialogContent dividers>
          {selectedDealerOrder ? (
            <Box display="grid" gap={2}>
              <Box display="flex" justifyContent="space-between" flexWrap="wrap" gap={2}>
                <Box>
                  <Typography variant="subtitle2" fontWeight={800}>
                    {selectedDealerOrder.companyName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Dealer: {selectedDealerOrder.dealerName} ({selectedDealerOrder.dealerId})
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    GSTIN: {selectedDealerOrder.gstNumber} • {selectedDealerOrder.phone}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedDealerOrder.address}
                  </Typography>
                </Box>
                <Box textAlign={{ sm: 'right' }}>
                  <Chip
                    label={`Status: ${selectedDealerOrder.status}`}
                    color={
                      selectedDealerOrder.status === 'Delivered' ||
                      selectedDealerOrder.status === 'Approved'
                        ? 'success'
                        : selectedDealerOrder.status === 'Rejected' ||
                          selectedDealerOrder.status === 'Cancelled'
                        ? 'error'
                        : 'primary'
                    }
                  />
                  <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
                    Ordered: {formatDateTime(selectedDealerOrder.createdAt)}
                  </Typography>
                </Box>
              </Box>

              <Divider />

              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Product</TableCell>
                    <TableCell>Dealer Price</TableCell>
                    <TableCell>Qty</TableCell>
                    <TableCell align="right">Line Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {selectedDealerOrder.items.map((item) => (
                    <TableRow key={item.productId}>
                      <TableCell>{item.name}</TableCell>
                      <TableCell>{formatCurrency(item.dealerPrice)}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {formatCurrency(item.dealerPrice * item.quantity)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Box display="grid" gap={0.5} justifyContent="end" textAlign="right">
                <Typography variant="body2">
                  Subtotal: {formatCurrency(selectedDealerOrder.subtotal)}
                </Typography>
                <Typography variant="body2">
                  GST (18%): {formatCurrency(selectedDealerOrder.gst)}
                </Typography>
                <Typography variant="body2">
                  Delivery: {formatCurrency(selectedDealerOrder.deliveryCharge)}
                </Typography>
                <Typography variant="h6" fontWeight={800} color="primary.dark">
                  Grand Total: {formatCurrency(selectedDealerOrder.grandTotal)}
                </Typography>
              </Box>

              <Divider />

              <Stack direction="row" flexWrap="wrap" gap={1}>
                {(
                  ['Approved', 'Rejected', 'Packed', 'Shipped', 'Delivered'] as DealerOrderStatus[]
                ).map((st) => (
                  <Button
                    key={st}
                    size="small"
                    variant={selectedDealerOrder.status === st ? 'contained' : 'outlined'}
                    color={
                      st === 'Rejected'
                        ? 'error'
                        : st === 'Approved' || st === 'Delivered'
                        ? 'secondary'
                        : 'primary'
                    }
                    onClick={() =>
                      updateDealerMutation.mutate({
                        order: selectedDealerOrder,
                        status: st,
                      })
                    }
                  >
                    {st === 'Approved'
                      ? 'Approve'
                      : st === 'Rejected'
                      ? 'Reject'
                      : st}
                  </Button>
                ))}
              </Stack>
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedDealerOrder(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
