import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid2 as Grid,
  Typography,
} from '@mui/material';
import { useAdminAuth } from '../context/AdminAuthContext';
import { firebaseConfig } from '../firebase/config';

export const SettingsPage: React.FC = () => {
  const { adminUser } = useAdminAuth();

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" mb={1.5}>
              Firebase Connection
            </Typography>
            <Chip label="Connected" color="secondary" size="small" sx={{ mb: 2 }} />
            <Box display="grid" gap={1}>
              <Typography variant="body2">
                <strong>Project ID:</strong> {firebaseConfig.projectId}
              </Typography>
              <Typography variant="body2">
                <strong>Auth Domain:</strong> {firebaseConfig.authDomain}
              </Typography>
              <Typography variant="body2">
                <strong>Storage Bucket:</strong> {firebaseConfig.storageBucket}
              </Typography>
              <Typography variant="body2">
                <strong>Collections Synced:</strong> users, orders, dealer_orders,
                products, dealers, service_requests, notifications
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" mb={1.5}>
              Tax, Delivery &amp; Admin Session
            </Typography>
            <Box display="grid" gap={1}>
              <Typography variant="body2">
                <strong>Signed-in Admin:</strong> {adminUser?.displayName || 'Admin'} (
                {adminUser?.email})
              </Typography>
              <Divider sx={{ my: 1 }} />
              <Typography variant="body2">
                <strong>GST Rate:</strong> 18% (Applied to customer &amp; dealer invoices)
              </Typography>
              <Typography variant="body2">
                <strong>Customer Delivery Rule:</strong> Free above ₹999 (₹99 otherwise)
              </Typography>
              <Typography variant="body2">
                <strong>Dealer Freight Rule:</strong> Free above ₹25,000 (₹499 otherwise)
              </Typography>
              <Typography variant="body2">
                <strong>Currency:</strong> Indian Rupee (₹ INR)
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};
