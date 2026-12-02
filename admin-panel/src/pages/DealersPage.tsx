import React, { useState } from 'react';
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
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  Block as SuspendIcon,
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchDealerOrders,
  fetchDealers,
  updateDealerApprovalStatus,
} from '../services/adminFirestoreService';
import { DealerRecord, DealerStatus } from '../types';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export const DealersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedDealer, setSelectedDealer] = useState<DealerRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: dealers = [], isLoading } = useQuery({
    queryKey: ['dealers'],
    queryFn: fetchDealers,
  });

  const { data: dealerOrders = [] } = useQuery({
    queryKey: ['dealer-orders'],
    queryFn: fetchDealerOrders,
  });

  const statusMutation = useMutation({
    mutationFn: ({ dealer, status }: { dealer: DealerRecord; status: DealerStatus }) =>
      updateDealerApprovalStatus(
        dealer,
        status,
        status === 'Approved'
          ? 'KYC & GSTIN verified by Admin.'
          : `Account marked ${status} by Admin.`
      ),
    onSuccess: (_, vars) => {
      setNotice(`${vars.dealer.businessName} updated to ${vars.status}.`);
      void queryClient.invalidateQueries({ queryKey: ['dealers'] });
    },
  });

  const selectedDealerOrders = selectedDealer
    ? dealerOrders.filter((o) => o.userId === selectedDealer.userId)
    : [];

  return (
    <Box display="grid" gap={2.5}>
      {notice ? (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      ) : null}

      <Card>
        <CardContent>
          <Typography variant="h6" mb={2}>
            Dealers &amp; Approval Management ({dealers.length})
          </Typography>

          {isLoading ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress />
            </Box>
          ) : dealers.length === 0 ? (
            <Alert severity="info">
              No dealer accounts registered yet. Dealers can register from the mobile app Dealer Portal.
            </Alert>
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Dealer ID</TableCell>
                    <TableCell>Company / Owner</TableCell>
                    <TableCell>GSTIN</TableCell>
                    <TableCell>Location</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dealers.map((dealer) => (
                    <TableRow key={dealer.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{dealer.dealerId}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {dealer.businessName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {dealer.ownerName} • {dealer.mobile}
                        </Typography>
                      </TableCell>
                      <TableCell>{dealer.gstin}</TableCell>
                      <TableCell>
                        {dealer.city}, {dealer.state}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={dealer.status}
                          color={
                            dealer.status === 'Approved'
                              ? 'success'
                              : dealer.status === 'Pending'
                              ? 'warning'
                              : 'error'
                          }
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<ViewIcon />}
                            onClick={() => setSelectedDealer(dealer)}
                          >
                            Details
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            color="secondary"
                            startIcon={<ApproveIcon />}
                            onClick={() =>
                              statusMutation.mutate({ dealer, status: 'Approved' })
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
                              statusMutation.mutate({ dealer, status: 'Rejected' })
                            }
                          >
                            Reject
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="warning"
                            startIcon={<SuspendIcon />}
                            onClick={() =>
                              statusMutation.mutate({ dealer, status: 'Suspended' })
                            }
                          >
                            Suspend
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(selectedDealer)}
        onClose={() => setSelectedDealer(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle fontWeight={800}>
          Dealer Details — {selectedDealer?.businessName}
        </DialogTitle>
        <DialogContent dividers>
          {selectedDealer ? (
            <Box display="grid" gap={1.2}>
              <Typography variant="body2">
                <strong>Dealer ID:</strong> {selectedDealer.dealerId}
              </Typography>
              <Typography variant="body2">
                <strong>Owner Name:</strong> {selectedDealer.ownerName}
              </Typography>
              <Typography variant="body2">
                <strong>GST Number:</strong> {selectedDealer.gstin}
              </Typography>
              <Typography variant="body2">
                <strong>Phone:</strong> {selectedDealer.mobile}
              </Typography>
              <Typography variant="body2">
                <strong>Email:</strong> {selectedDealer.email}
              </Typography>
              <Typography variant="body2">
                <strong>Address:</strong>{' '}
                {selectedDealer.address ||
                  `${selectedDealer.city}, ${selectedDealer.district}, ${selectedDealer.state}`}
              </Typography>
              <Typography variant="body2">
                <strong>Service PIN Codes:</strong> {selectedDealer.pinCodes}
              </Typography>
              <Typography variant="body2">
                <strong>Registered At:</strong> {formatDateTime(selectedDealer.createdAt)}
              </Typography>

              <Typography variant="subtitle2" fontWeight={800} mt={2}>
                Dealer Bulk Orders ({selectedDealerOrders.length})
              </Typography>
              {selectedDealerOrders.map((order) => (
                <Box
                  key={order.id}
                  sx={{ p: 1.2, borderRadius: 2, border: '1px solid #E2E8F0' }}
                >
                  <Typography variant="body2" fontWeight={700}>
                    {order.orderId} • {formatCurrency(order.grandTotal)} ({order.status})
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDateTime(order.createdAt)}
                  </Typography>
                </Box>
              ))}
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedDealer(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
