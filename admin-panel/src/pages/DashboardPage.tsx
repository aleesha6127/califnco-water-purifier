import React, { useEffect, useMemo } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid2 as Grid,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  People as CustomersIcon,
  Storefront as DealersIcon,
  Today as TodayIcon,
  CurrencyRupee as RevenueIcon,
  Build as ServiceIcon,
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  fetchCustomerOrders,
  fetchCustomers,
  fetchDealerOrders,
  fetchDealers,
  fetchServiceRequests,
  subscribeToCustomerOrders,
  subscribeToDealerOrders,
  updateDealerApprovalStatus,
} from '../services/adminFirestoreService';
import { DealerRecord } from '../types';
import { formatCurrency, formatDateTime, isTodayIso } from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: fetchCustomers,
  });
  const { data: dealers = [] } = useQuery({
    queryKey: ['dealers'],
    queryFn: fetchDealers,
  });
  const { data: orders = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['customer-orders'],
    queryFn: fetchCustomerOrders,
  });
  const { data: dealerOrders = [] } = useQuery({
    queryKey: ['dealer-orders'],
    queryFn: fetchDealerOrders,
  });
  const { data: serviceRequests = [] } = useQuery({
    queryKey: ['service-requests'],
    queryFn: fetchServiceRequests,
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

  const dealerDecisionMutation = useMutation({
    mutationFn: ({
      dealer,
      status,
    }: {
      dealer: DealerRecord;
      status: 'Approved' | 'Rejected';
    }) => updateDealerApprovalStatus(dealer, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['dealers'] });
    },
  });

  const stats = useMemo(() => {
    const customerOnlyCount = customers.filter((c) => c.role !== 'dealer').length;
    const todaysOrdersCount =
      orders.filter((o) => isTodayIso(o.createdAt)).length +
      dealerOrders.filter((o) => isTodayIso(o.createdAt)).length;
    const totalRevenue =
      orders.reduce((s, o) => s + o.grandTotal, 0) +
      dealerOrders.reduce((s, o) => s + o.grandTotal, 0);

    return {
      totalCustomers: customerOnlyCount,
      totalDealers: dealers.length,
      todaysOrders: todaysOrdersCount,
      revenue: totalRevenue,
      serviceRequests: serviceRequests.length,
    };
  }, [customers, dealers.length, dealerOrders, orders, serviceRequests.length]);

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach((order) => {
      order.items.forEach((item) => {
        map.set(item.category, (map.get(item.category) ?? 0) + item.price * item.quantity);
      });
    });
    if (map.size === 0) {
      return [
        { category: 'RO Systems', revenue: 0 },
        { category: 'Water Purifiers', revenue: 0 },
        { category: 'UV Purifiers', revenue: 0 },
        { category: 'Filters', revenue: 0 },
      ];
    }
    return Array.from(map.entries()).map(([category, revenue]) => ({
      category,
      revenue,
    }));
  }, [orders]);

  const pendingDealers = useMemo(
    () => dealers.filter((d) => d.status === 'Pending'),
    [dealers]
  );

  const statCards = [
    {
      label: 'Total Customers',
      value: String(stats.totalCustomers),
      icon: <CustomersIcon />,
      color: '#0099FF',
      bg: '#E6F4FF',
    },
    {
      label: 'Total Dealers',
      value: String(stats.totalDealers),
      icon: <DealersIcon />,
      color: '#0284C7',
      bg: '#E0F2FE',
    },
    {
      label: "Today's Orders",
      value: String(stats.todaysOrders),
      icon: <TodayIcon />,
      color: '#00C853',
      bg: '#E8F5E9',
    },
    {
      label: 'Total Revenue',
      value: formatCurrency(stats.revenue),
      icon: <RevenueIcon />,
      color: '#0F766E',
      bg: '#CCFBF1',
    },
    {
      label: 'Service Requests',
      value: String(stats.serviceRequests),
      icon: <ServiceIcon />,
      color: '#F59E0B',
      bg: '#FEF3C7',
    },
  ];

  return (
    <Box display="grid" gap={3}>
      <Grid container spacing={2.5}>
        {statCards.map((card) => (
          <Grid key={card.label} size={{ xs: 12, sm: 6, md: 4, lg: 2.4 }}>
            <Card sx={{ '&:hover': { transform: 'translateY(-2px)' } }}>
              <CardContent>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2.5,
                    bgcolor: card.bg,
                    color: card.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mb: 1.5,
                  }}
                >
                  {card.icon}
                </Box>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  {card.label}
                </Typography>
                <Typography variant="h5" mt={0.5}>
                  {card.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" mb={2}>
                Revenue by Category (INR)
              </Typography>
              <Box sx={{ width: '100%', height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="category" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip
                      formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                    />
                    <Bar dataKey="revenue" fill="#0099FF" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" mb={2}>
                Pending Dealer Approvals ({pendingDealers.length})
              </Typography>
              {pendingDealers.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  All dealer applications have been reviewed.
                </Typography>
              ) : (
                <Box display="grid" gap={1.5}>
                  {pendingDealers.slice(0, 5).map((dealer) => (
                    <Box
                      key={dealer.id}
                      sx={{
                        p: 1.5,
                        borderRadius: 2.5,
                        border: '1px solid #E2E8F0',
                        bgcolor: '#F8FAFC',
                      }}
                    >
                      <Typography variant="subtitle2" fontWeight={700}>
                        {dealer.businessName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {dealer.ownerName} • GSTIN: {dealer.gstin} • {dealer.city}
                      </Typography>
                      <Box display="flex" gap={1} mt={1}>
                        <Button
                          size="small"
                          variant="contained"
                          color="secondary"
                          startIcon={<ApproveIcon />}
                          onClick={() =>
                            dealerDecisionMutation.mutate({ dealer, status: 'Approved' })
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={<RejectIcon />}
                          onClick={() =>
                            dealerDecisionMutation.mutate({ dealer, status: 'Rejected' })
                          }
                        >
                          Reject
                        </Button>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Typography variant="h6" mb={2}>
            Recent Customer Orders
          </Typography>
          {loadingOrders ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress />
            </Box>
          ) : orders.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No orders placed yet.
            </Typography>
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Order ID</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell>Total</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {orders.slice(0, 8).map((order) => (
                    <TableRow key={order.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{order.orderId}</TableCell>
                      <TableCell>
                        {order.customerName}
                        <Typography variant="caption" color="text.secondary" display="block">
                          {order.mobile}
                        </Typography>
                      </TableCell>
                      <TableCell>{formatDateTime(order.createdAt)}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>
                        {formatCurrency(order.grandTotal)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={order.deliveryStatus}
                          color={
                            order.deliveryStatus === 'Delivered'
                              ? 'success'
                              : order.deliveryStatus === 'Cancelled'
                              ? 'error'
                              : 'primary'
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};
