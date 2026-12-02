import React, { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  MenuItem,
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchServiceRequests,
  updateServiceRequest,
} from '../services/adminFirestoreService';
import { ServiceRequest, ServiceRequestStatus } from '../types';
import { formatDateTime } from '../utils/formatters';

type Bucket = 'all' | 'pending' | 'assigned' | 'completed';

const STATUS_OPTIONS: ServiceRequestStatus[] = [
  'Pending',
  'Scheduled',
  'Assigned',
  'In Progress',
  'Completed',
];

function getBucket(status: ServiceRequestStatus): Bucket {
  if (status === 'Completed') return 'completed';
  if (status === 'Assigned' || status === 'In Progress') return 'assigned';
  return 'pending';
}

export const ServiceRequestsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [bucket, setBucket] = useState<Bucket>('all');
  const [techInputs, setTechInputs] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['service-requests'],
    queryFn: fetchServiceRequests,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      req,
      status,
      technician,
    }: {
      req: ServiceRequest;
      status: ServiceRequestStatus;
      technician?: string;
    }) => updateServiceRequest(req, status, technician),
    onSuccess: (_, vars) => {
      setNotice(
        `Service request ${vars.req.requestNumber} updated to ${vars.status}.`
      );
      void queryClient.invalidateQueries({ queryKey: ['service-requests'] });
    },
  });

  const filtered = useMemo(() => {
    if (bucket === 'all') return requests;
    return requests.filter((r) => getBucket(r.status) === bucket);
  }, [bucket, requests]);

  return (
    <Box display="grid" gap={2.5}>
      {notice ? (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      ) : null}

      <Card>
        <CardContent>
          <Tabs value={bucket} onChange={(_, v) => setBucket(v)} sx={{ mb: 2 }}>
            <Tab label={`All (${requests.length})`} value="all" />
            <Tab
              label={`Pending (${
                requests.filter((r) => getBucket(r.status) === 'pending').length
              })`}
              value="pending"
            />
            <Tab
              label={`Assigned (${
                requests.filter((r) => getBucket(r.status) === 'assigned').length
              })`}
              value="assigned"
            />
            <Tab
              label={`Completed (${
                requests.filter((r) => getBucket(r.status) === 'completed').length
              })`}
              value="completed"
            />
          </Tabs>

          {isLoading ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress />
            </Box>
          ) : filtered.length === 0 ? (
            <Alert severity="info">No service requests in this category.</Alert>
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Request #</TableCell>
                    <TableCell>Customer &amp; Product</TableCell>
                    <TableCell>Preferred Date</TableCell>
                    <TableCell>Technician</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filtered.map((req) => (
                    <TableRow key={req.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>
                        {req.requestNumber}
                        <Typography variant="caption" color="text.secondary" display="block">
                          {formatDateTime(req.createdAt)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {req.customerName} ({req.mobile})
                        </Typography>
                        <Typography variant="caption" color="primary.main" display="block">
                          {req.productName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {req.address} — {req.problemDescription}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={req.preferredDate} />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          placeholder="Assign technician"
                          value={techInputs[req.id] ?? req.assignedTechnician ?? ''}
                          onChange={(e) =>
                            setTechInputs((p) => ({ ...p, [req.id]: e.target.value }))
                          }
                          sx={{ minWidth: 150 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          value={req.status}
                          onChange={(e) =>
                            updateMutation.mutate({
                              req,
                              status: e.target.value as ServiceRequestStatus,
                              technician:
                                techInputs[req.id] ?? req.assignedTechnician,
                            })
                          }
                          sx={{ minWidth: 145 }}
                        >
                          {STATUS_OPTIONS.map((st) => (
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
          )}
        </CardContent>
      </Card>
    </Box>
  );
};
