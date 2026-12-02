import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid2 as Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Send as SendIcon } from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  dispatchAdminNotification,
  fetchCustomers,
  fetchNotifications,
} from '../services/adminFirestoreService';
import { formatDateTime } from '../utils/formatters';

export const NotificationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [targetUserId, setTargetUserId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const { data: users = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: fetchCustomers,
  });

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: fetchNotifications,
  });

  const sendMutation = useMutation({
    mutationFn: async () => {
      const selected = users.find((u) => u.uid === targetUserId);
      if (!selected) throw new Error('Select a user first.');
      await dispatchAdminNotification({
        userId: selected.uid,
        title: title.trim(),
        message: message.trim(),
        category: selected.role === 'dealer' ? 'dealer' : 'order',
        recipientEmail: selected.email,
        recipientMobile: selected.phoneNumber,
      });
    },
    onSuccess: () => {
      setTitle('');
      setMessage('');
      setNotice('Notification dispatched across Push, Email & SMS logs.');
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 5 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" mb={2}>
              Send Customer / Dealer Notification
            </Typography>
            {notice ? (
              <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice(null)}>
                {notice}
              </Alert>
            ) : null}

            <Stack spacing={2}>
              <TextField
                select
                label="Recipient (Customer or Dealer)"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                fullWidth
              >
                {users.map((u) => (
                  <MenuItem key={u.uid} value={u.uid}>
                    {u.displayName || u.email} ({u.role || 'customer'})
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                label="Notification Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                fullWidth
              />

              <TextField
                label="Message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                multiline
                rows={3}
                fullWidth
              />

              <Button
                variant="contained"
                startIcon={<SendIcon />}
                disabled={!targetUserId || !title.trim() || !message.trim() || sendMutation.isPending}
                onClick={() => sendMutation.mutate()}
              >
                {sendMutation.isPending ? 'Sending...' : 'Send Push / Email / SMS'}
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 7 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" mb={2}>
              Recent Dispatched Notifications ({notifications.length})
            </Typography>
            {isLoading ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {notifications.slice(0, 20).map((item) => (
                  <Box
                    key={item.id}
                    sx={{ p: 1.5, borderRadius: 2.5, border: '1px solid #E2E8F0' }}
                  >
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Typography variant="subtitle2" fontWeight={700}>
                        {item.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(item.createdAt)}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" my={0.5}>
                      {item.message}
                    </Typography>
                    <Stack direction="row" spacing={0.8}>
                      {item.channels.map((ch) => (
                        <Chip key={ch} size="small" label={ch} color="primary" variant="outlined" />
                      ))}
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};
