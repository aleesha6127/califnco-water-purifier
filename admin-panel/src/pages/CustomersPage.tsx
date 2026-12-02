import React, { useMemo, useState } from 'react';
import {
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Visibility as ViewIcon } from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { fetchCustomerOrders, fetchCustomers } from '../services/adminFirestoreService';
import { CustomerProfile } from '../types';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export const CustomersPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: fetchCustomers,
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['customer-orders'],
    queryFn: fetchCustomerOrders,
  });

  const customers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (u.role === 'dealer') return false;
      if (!q) return true;
      return (
        u.displayName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        (u.phoneNumber ?? '').toLowerCase().includes(q)
      );
    });
  }, [search, users]);

  const customerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    return orders.filter((o) => o.userId === selectedCustomer.uid);
  }, [orders, selectedCustomer]);

  return (
    <Box display="grid" gap={2.5}>
      <Card>
        <CardContent>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={2}
            mb={2}
          >
            <Typography variant="h6">Customers ({customers.length})</Typography>
            <TextField
              size="small"
              placeholder="Search customer by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: 260 }}
            />
          </Box>

          {isLoading ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress />
            </Box>
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Customer</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Phone</TableCell>
                    <TableCell>Orders</TableCell>
                    <TableCell>Total Spent</TableCell>
                    <TableCell align="right">Details</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {customers.map((customer) => {
                    const custOrders = orders.filter((o) => o.userId === customer.uid);
                    const totalSpent = custOrders.reduce(
                      (sum, o) => sum + o.grandTotal,
                      0
                    );
                    return (
                      <TableRow key={customer.uid} hover>
                        <TableCell sx={{ fontWeight: 700 }}>
                          {customer.displayName || 'AquaPure User'}
                          {customer.role === 'admin' ? (
                            <Chip
                              size="small"
                              label="Admin"
                              color="primary"
                              sx={{ ml: 1 }}
                            />
                          ) : null}
                        </TableCell>
                        <TableCell>{customer.email}</TableCell>
                        <TableCell>{customer.phoneNumber || '—'}</TableCell>
                        <TableCell>{custOrders.length}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>
                          {formatCurrency(totalSpent)}
                        </TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<ViewIcon />}
                            onClick={() => setSelectedCustomer(customer)}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Box>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle fontWeight={800}>
          Customer Details — {selectedCustomer?.displayName}
        </DialogTitle>
        <DialogContent dividers>
          {selectedCustomer ? (
            <Box display="grid" gap={1.2}>
              <Typography variant="body2">
                <strong>UID:</strong> {selectedCustomer.uid}
              </Typography>
              <Typography variant="body2">
                <strong>Email:</strong> {selectedCustomer.email}
              </Typography>
              <Typography variant="body2">
                <strong>Phone:</strong> {selectedCustomer.phoneNumber || '—'}
              </Typography>
              <Typography variant="body2">
                <strong>Joined:</strong> {formatDateTime(selectedCustomer.createdAt)}
              </Typography>

              <Typography variant="subtitle2" fontWeight={800} mt={2}>
                Order History ({customerOrders.length})
              </Typography>
              {customerOrders.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No orders placed yet by this customer.
                </Typography>
              ) : (
                customerOrders.map((order) => (
                  <Box
                    key={order.id}
                    sx={{ p: 1.2, borderRadius: 2, border: '1px solid #E2E8F0' }}
                  >
                    <Typography variant="body2" fontWeight={700}>
                      {order.orderId} • {formatCurrency(order.grandTotal)} (
                      {order.deliveryStatus})
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatDateTime(order.createdAt)} • {order.items.length} item(s)
                    </Typography>
                  </Box>
                ))
              )}
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedCustomer(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
