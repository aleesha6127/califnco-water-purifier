import React, { useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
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
  Grid2 as Grid,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  CloudUpload as UploadIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Sync as SyncIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PRODUCTS as DEFAULT_PRODUCTS } from '../data/defaultCatalog';
import {
  deleteProduct,
  fetchCategories,
  fetchProducts,
  removeCategory,
  saveCategory,
  seedProductsToFirestore,
  uploadProductImage,
  upsertProduct,
} from '../services/adminFirestoreService';
import { Product } from '../types';
import { formatCurrency, getDefaultDealerPrice } from '../utils/formatters';

const EMPTY_PRODUCT: Product = {
  id: '',
  name: '',
  description: '',
  price: 12999,
  dealerPrice: 10999,
  minBulkQty: 3,
  category: 'Water Purifiers',
  image: '',
  rating: 4.7,
  stock: 20,
  capacity: '12 L/hr',
  warranty: '1 Year',
};

export const ProductsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product>(EMPTY_PRODUCT);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const seedMutation = useMutation({
    mutationFn: () => seedProductsToFirestore(DEFAULT_PRODUCTS),
    onSuccess: (count) => {
      setNotice(`Synced ${count} products with Customer & Dealer prices to Firestore.`);
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const saveMutation = useMutation({
    mutationFn: upsertProduct,
    onSuccess: () => {
      setDialogOpen(false);
      setNotice('Product saved to Firestore.');
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      setNotice('Product deleted from Firestore.');
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const addCatMutation = useMutation({
    mutationFn: saveCategory,
    onSuccess: () => {
      setNewCategory('');
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  const delCatMutation = useMutation({
    mutationFn: removeCategory,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [catFilter, products, search]);

  const handleOpenAdd = () => {
    setEditing({
      ...EMPTY_PRODUCT,
      id: `aq-${String(products.length + 1).padStart(3, '0')}`,
      category: categories[0] ?? 'Water Purifiers',
    });
    setDialogOpen(true);
  };

  const handleOpenEdit = (product: Product) => {
    setEditing({
      ...product,
      dealerPrice: product.dealerPrice ?? getDefaultDealerPrice(product.price),
      minBulkQty: product.minBulkQty ?? 3,
    });
    setDialogOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadProductImage(file, editing.id || 'product');
      setEditing((prev) => ({ ...prev, image: url }));
    } finally {
      setUploadingImage(false);
    }
  };

  return (
    <Box display="grid" gap={3}>
      {notice ? (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      ) : null}

      {/* Category Management */}
      <Card>
        <CardContent>
          <Typography variant="h6" mb={1.5}>
            Category Management
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} mb={2}>
            <TextField
              size="small"
              label="New Category Name"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            />
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addCatMutation.mutate(newCategory)}
              disabled={!newCategory.trim()}
            >
              Add Category
            </Button>
          </Stack>
          <Box display="flex" flexWrap="wrap" gap={1}>
            {categories.map((cat) => (
              <Chip
                key={cat}
                label={cat}
                color={catFilter === cat ? 'primary' : 'default'}
                onClick={() => setCatFilter(catFilter === cat ? 'All' : cat)}
                onDelete={() => delCatMutation.mutate(cat)}
              />
            ))}
          </Box>
        </CardContent>
      </Card>

      {/* Catalog Actions & Table */}
      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ md: 'center' }}
            spacing={2}
            mb={2.5}
          >
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} flex={1}>
              <TextField
                size="small"
                placeholder="Search products by name, SKU, category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ minWidth: 260 }}
              />
              <TextField
                select
                size="small"
                label="Category"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="All">All Categories</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <Stack direction="row" spacing={1.5}>
              <Button
                variant="outlined"
                startIcon={<SyncIcon />}
                onClick={() => seedMutation.mutate()}
                disabled={seedMutation.isPending}
              >
                {seedMutation.isPending ? 'Syncing...' : 'Seed 60 Products'}
              </Button>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleOpenAdd}
              >
                Add Product
              </Button>
            </Stack>
          </Stack>

          {isLoading ? (
            <Box display="flex" justifyContent="center" py={5}>
              <CircularProgress />
            </Box>
          ) : filtered.length === 0 ? (
            <Alert severity="info">
              No products found in Firestore `products` collection yet. Click{' '}
              <strong>Seed 60 Products</strong> above to initialize the catalog with Customer &amp; Dealer pricing.
            </Alert>
          ) : (
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Product</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Customer Price</TableCell>
                    <TableCell>Dealer Price</TableCell>
                    <TableCell>Stock</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filtered.map((product) => (
                    <TableRow key={product.id} hover>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1.5}>
                          <Avatar
                            variant="rounded"
                            src={product.image}
                            sx={{ width: 44, height: 44 }}
                          />
                          <Box>
                            <Typography variant="body2" fontWeight={700}>
                              {product.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {product.id}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={product.category} />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>
                        {formatCurrency(product.price)}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: 'secondary.dark' }}>
                        {formatCurrency(
                          product.dealerPrice ?? getDefaultDealerPrice(product.price)
                        )}
                      </TableCell>
                      <TableCell>{product.stock}</TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleOpenEdit(product)}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => deleteMutation.mutate(product.id)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Product Modal */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle fontWeight={800}>
          {products.some((p) => p.id === editing.id) ? 'Edit Product' : 'Add Product'}
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ pt: 0.5 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Product ID"
                value={editing.id}
                onChange={(e) => setEditing((p) => ({ ...p, id: e.target.value }))}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                select
                label="Category"
                value={editing.category}
                onChange={(e) => setEditing((p) => ({ ...p, category: e.target.value }))}
                fullWidth
              >
                {categories.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                label="Product Name"
                value={editing.name}
                onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
                fullWidth
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                label="Description"
                value={editing.description}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, description: e.target.value }))
                }
                fullWidth
                multiline
                rows={3}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Customer Price (₹)"
                type="number"
                value={editing.price}
                onChange={(e) => {
                  const val = Number(e.target.value) || 0;
                  setEditing((p) => ({
                    ...p,
                    price: val,
                    dealerPrice: getDefaultDealerPrice(val),
                  }));
                }}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Dealer Price (₹)"
                type="number"
                value={editing.dealerPrice ?? ''}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    dealerPrice: Number(e.target.value) || 0,
                  }))
                }
                fullWidth
              />
            </Grid>

            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField
                label="Stock"
                type="number"
                value={editing.stock}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, stock: Number(e.target.value) || 0 }))
                }
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <TextField
                label="Min Bulk Qty"
                type="number"
                value={editing.minBulkQty ?? 3}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    minBulkQty: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                label="Rating"
                type="number"
                value={editing.rating}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, rating: Number(e.target.value) || 4.5 }))
                }
                fullWidth
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                label="Image URL"
                value={editing.image}
                onChange={(e) => setEditing((p) => ({ ...p, image: e.target.value }))}
                fullWidth
              />
              <Button
                component="label"
                variant="outlined"
                startIcon={<UploadIcon />}
                sx={{ mt: 1 }}
                disabled={uploadingImage}
              >
                {uploadingImage ? 'Uploading Image...' : 'Upload Image File'}
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleImageUpload}
                />
              </Button>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!editing.id || !editing.name || saveMutation.isPending}
            onClick={() => saveMutation.mutate(editing)}
          >
            {saveMutation.isPending ? 'Saving...' : 'Save Product'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
