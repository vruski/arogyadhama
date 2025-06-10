import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle
} from "@/components/ui/dialog";
import { 
  Package, 
  Plus, 
  Edit, 
  Trash2, 
  AlertTriangle, 
  Search, 
  TrendingUp,
  TrendingDown,
  Activity,
  Save,
  Eye,
  Download
} from "lucide-react";

const medicineSchema = z.object({
  name: z.string().min(1, "Medicine name is required"),
  manufacturer: z.string().optional(),
  price: z.string().min(1, "Price is required"),
  quantity: z.number().min(0, "Quantity must be positive"),
  reorderLevel: z.number().min(0, "Reorder level must be positive"),
  unit: z.string().default("pcs"),
  expiryDate: z.string().optional(),
});

const stockTransactionSchema = z.object({
  medicineId: z.number(),
  transactionType: z.enum(["purchase", "sale", "adjustment"]),
  quantity: z.number().min(1, "Quantity must be positive"),
  rate: z.string().optional(),
  amount: z.string().optional(),
  notes: z.string().optional(),
});

type MedicineForm = z.infer<typeof medicineSchema>;
type StockTransactionForm = z.infer<typeof stockTransactionSchema>;

export default function StockManagement() {
  const { toast } = useToast();
  const [showMedicineForm, setShowMedicineForm] = useState(false);
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<any>(null);
  const [selectedMedicine, setSelectedMedicine] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [stockFilter, setStockFilter] = useState("");

  const { data: medicines = [], isLoading } = useQuery({
    queryKey: ["/api/medicines"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/medicines");
      return await response.json();
    },
  });

  const { data: lowStockMedicines = [] } = useQuery({
    queryKey: ["/api/medicines/low-stock"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/medicines/low-stock");
      return await response.json();
    },
  });

  // Ensure lowStockMedicines is always an array
  const safeLoweStockMedicines = Array.isArray(lowStockMedicines) ? lowStockMedicines : [];

  const medicineForm = useForm<MedicineForm>({
    resolver: zodResolver(medicineSchema),
    defaultValues: {
      name: "",
      manufacturer: "",
      price: "",
      quantity: 0,
      reorderLevel: 10,
      unit: "pcs",
      expiryDate: "",
    },
  });

  const transactionForm = useForm<StockTransactionForm>({
    resolver: zodResolver(stockTransactionSchema),
    defaultValues: {
      medicineId: 0,
      transactionType: "purchase",
      quantity: 1,
      rate: "",
      amount: "",
      notes: "",
    },
  });

  const medicineMutation = useMutation({
    mutationFn: ({ id, data }: { id?: number; data: MedicineForm }) => {
      if (id) {
        return apiRequest("PUT", `/api/medicines/${id}`, data);
      } else {
        return apiRequest("POST", "/api/medicines", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/medicines"] });
      queryClient.invalidateQueries({ queryKey: ["/api/medicines/low-stock"] });
      toast({
        title: "Success",
        description: `Medicine ${editingMedicine ? 'updated' : 'added'} successfully.`,
      });
      resetMedicineForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const transactionMutation = useMutation({
    mutationFn: (data: StockTransactionForm) =>
      apiRequest("POST", "/api/stock-transactions", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/medicines"] });
      queryClient.invalidateQueries({ queryKey: ["/api/medicines/low-stock"] });
      toast({
        title: "Transaction Recorded",
        description: "Stock transaction has been recorded successfully.",
      });
      resetTransactionForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onMedicineSubmit = (data: MedicineForm) => {
    medicineMutation.mutate({
      id: editingMedicine?.id,
      data,
    });
  };

  const onTransactionSubmit = (data: StockTransactionForm) => {
    const amount = data.rate && data.quantity ? 
      (parseFloat(data.rate) * data.quantity).toString() : 
      data.amount;
    
    transactionMutation.mutate({
      ...data,
      amount,
    });
  };

  const handleEditMedicine = (medicine: any) => {
    setEditingMedicine(medicine);
    medicineForm.reset({
      ...medicine,
      price: medicine.price?.toString() || "",
      expiryDate: medicine.expiryDate || "",
    });
    setShowMedicineForm(true);
  };

  const handleNewTransaction = (medicine: any) => {
    setSelectedMedicine(medicine);
    transactionForm.reset({
      medicineId: medicine.id,
      transactionType: "purchase",
      quantity: 1,
      rate: medicine.price?.toString() || "",
      amount: "",
      notes: "",
    });
    setShowTransactionForm(true);
  };

  const resetMedicineForm = () => {
    setEditingMedicine(null);
    setShowMedicineForm(false);
    medicineForm.reset();
  };

  const resetTransactionForm = () => {
    setSelectedMedicine(null);
    setShowTransactionForm(false);
    transactionForm.reset();
  };

  const filteredMedicines = medicines.filter((medicine: any) => {
    const matchesSearch = !searchQuery || 
      medicine.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      medicine.manufacturer?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStock = !stockFilter || stockFilter === "all" || 
      (stockFilter === "low" && medicine.quantity <= medicine.reorderLevel) ||
      (stockFilter === "normal" && medicine.quantity > medicine.reorderLevel) ||
      (stockFilter === "out" && medicine.quantity === 0);
    
    return matchesSearch && matchesStock;
  });

  const getStockStatus = (medicine: any) => {
    if (medicine.quantity === 0) {
      return { status: "Out of Stock", variant: "destructive" as const, icon: AlertTriangle };
    } else if (medicine.quantity <= medicine.reorderLevel) {
      return { status: "Low Stock", variant: "destructive" as const, icon: TrendingDown };
    } else {
      return { status: "In Stock", variant: "default" as const, icon: TrendingUp };
    }
  };

  const formatCurrency = (amount: string | number) => {
    return `₹${parseFloat(amount?.toString() || "0").toFixed(2)}`;
  };

  const calculateTotalValue = () => {
    return medicines.reduce((total: number, medicine: any) => {
      return total + (parseFloat(medicine.price || "0") * medicine.quantity);
    }, 0);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-primary">
              Stock Management
            </h1>
            <p className="text-ayur-earth mt-1">
              Manage medicine inventory, stock levels, and transactions
            </p>
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => setShowMedicineForm(true)}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Medicine
            </Button>
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export Stock
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Medicines</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{medicines.length}</div>
              <p className="text-xs text-muted-foreground">
                Different medicines in stock
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{safeLoweStockMedicines.length}</div>
              <p className="text-xs text-muted-foreground">
                Need immediate attention
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {formatCurrency(calculateTotalValue())}
              </div>
              <p className="text-xs text-muted-foreground">
                Current stock value
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">
                {medicines.filter((m: any) => m.quantity === 0).length}
              </div>
              <p className="text-xs text-muted-foreground">
                Medicines unavailable
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="inventory" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="alerts">Low Stock Alerts</TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="space-y-6">
            {/* Filters */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary">Filters</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="search">Search Medicines</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                      <Input
                        id="search"
                        placeholder="Medicine name, manufacturer..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="stock-filter">Stock Status</Label>
                    <Select value={stockFilter} onValueChange={setStockFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All medicines" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Medicines</SelectItem>
                        <SelectItem value="normal">In Stock</SelectItem>
                        <SelectItem value="low">Low Stock</SelectItem>
                        <SelectItem value="out">Out of Stock</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>&nbsp;</Label>
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => {
                        setSearchQuery("");
                        setStockFilter("");
                      }}
                    >
                      Clear Filters
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Medicines List */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary">
                  Medicine Inventory ({filteredMedicines.length})
                </CardTitle>
                <CardDescription>
                  Manage your medicine stock and inventory levels
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Loading medicines...
                  </div>
                ) : filteredMedicines.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No medicines found matching your criteria
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredMedicines.map((medicine: any) => {
                      const stockInfo = getStockStatus(medicine);
                      const StockIcon = stockInfo.icon;
                      
                      return (
                        <div
                          key={medicine.id}
                          className="p-4 bg-ayur-warm rounded-lg"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-2">
                                <h3 className="font-semibold text-primary text-lg">
                                  {medicine.name}
                                </h3>
                                <Badge variant={stockInfo.variant}>
                                  <StockIcon className="w-3 h-3 mr-1" />
                                  {stockInfo.status}
                                </Badge>
                              </div>
                              
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Manufacturer:</span>
                                  <div className="font-medium">{medicine.manufacturer || "N/A"}</div>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Price per {medicine.unit}:</span>
                                  <div className="font-medium">{formatCurrency(medicine.price)}</div>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Current Stock:</span>
                                  <div className="font-medium">
                                    {medicine.quantity} {medicine.unit}
                                  </div>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Reorder Level:</span>
                                  <div className="font-medium">
                                    {medicine.reorderLevel} {medicine.unit}
                                  </div>
                                </div>
                              </div>

                              {medicine.expiryDate && (
                                <div className="mt-2 text-sm">
                                  <span className="text-muted-foreground">Expiry Date:</span>
                                  <span className="ml-2 font-medium">
                                    {new Date(medicine.expiryDate).toLocaleDateString()}
                                  </span>
                                </div>
                              )}
                            </div>
                            
                            <div className="flex flex-col space-y-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleNewTransaction(medicine)}
                              >
                                <Plus className="w-4 h-4 mr-1" />
                                Stock In/Out
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditMedicine(medicine)}
                              >
                                <Edit className="w-4 h-4 mr-1" />
                                Edit
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-primary flex items-center">
                  <AlertTriangle className="mr-2 h-5 w-5 text-destructive" />
                  Low Stock Alerts ({lowStockMedicines.length})
                </CardTitle>
                <CardDescription>
                  Medicines that need immediate restocking
                </CardDescription>
              </CardHeader>
              <CardContent>
                {safeLoweStockMedicines.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Package className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                    <p>All medicines are well stocked!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {safeLoweStockMedicines.map((medicine: any) => (
                      <div
                        key={medicine.id}
                        className="p-4 bg-red-50 border border-red-200 rounded-lg"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-destructive text-lg">
                              {medicine.name}
                            </div>
                            <div className="text-sm text-muted-foreground mt-1">
                              Current: {medicine.quantity} {medicine.unit} • 
                              Reorder at: {medicine.reorderLevel} {medicine.unit}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Price: {formatCurrency(medicine.price)} per {medicine.unit}
                            </div>
                          </div>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleNewTransaction(medicine)}
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Restock Now
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add/Edit Medicine Dialog */}
        <Dialog open={showMedicineForm} onOpenChange={setShowMedicineForm}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-serif text-primary">
                {editingMedicine ? "Edit Medicine" : "Add New Medicine"}
              </DialogTitle>
              <DialogDescription>
                {editingMedicine 
                  ? "Update medicine information and stock details" 
                  : "Add a new medicine to your inventory"
                }
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={medicineForm.handleSubmit(onMedicineSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="medicine-name">Medicine Name *</Label>
                  <Input
                    id="medicine-name"
                    placeholder="Enter medicine name"
                    {...medicineForm.register("name")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                  {medicineForm.formState.errors.name && (
                    <p className="text-sm text-red-500">
                      {medicineForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="manufacturer">Manufacturer</Label>
                  <Input
                    id="manufacturer"
                    placeholder="Manufacturer name"
                    {...medicineForm.register("manufacturer")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price per unit *</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...medicineForm.register("price")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                  {medicineForm.formState.errors.price && (
                    <p className="text-sm text-red-500">
                      {medicineForm.formState.errors.price.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Current Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="0"
                    {...medicineForm.register("quantity", { valueAsNumber: true })}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="unit">Unit</Label>
                  <Select 
                    value={medicineForm.watch("unit")}
                    onValueChange={(value) => medicineForm.setValue("unit", value)}
                  >
                    <SelectTrigger className="focus:ring-2 focus:ring-primary">
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pcs">Pieces</SelectItem>
                      <SelectItem value="bottles">Bottles</SelectItem>
                      <SelectItem value="tablets">Tablets</SelectItem>
                      <SelectItem value="capsules">Capsules</SelectItem>
                      <SelectItem value="ml">ML</SelectItem>
                      <SelectItem value="grams">Grams</SelectItem>
                      <SelectItem value="kg">Kilograms</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="reorderLevel">Reorder Level</Label>
                  <Input
                    id="reorderLevel"
                    type="number"
                    min="0"
                    {...medicineForm.register("reorderLevel", { valueAsNumber: true })}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expiryDate">Expiry Date</Label>
                  <Input
                    id="expiryDate"
                    type="date"
                    {...medicineForm.register("expiryDate")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetMedicineForm}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-primary text-white hover:bg-primary/90"
                  disabled={medicineMutation.isPending}
                >
                  {medicineMutation.isPending ? (
                    "Saving..."
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      {editingMedicine ? "Update" : "Add"} Medicine
                    </>
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Stock Transaction Dialog */}
        <Dialog open={showTransactionForm} onOpenChange={setShowTransactionForm}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-serif text-primary">
                Stock Transaction
              </DialogTitle>
              <DialogDescription>
                Record stock in, stock out, or adjustment for {selectedMedicine?.name}
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={transactionForm.handleSubmit(onTransactionSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="transactionType">Transaction Type</Label>
                <Select 
                  value={transactionForm.watch("transactionType")}
                  onValueChange={(value: "purchase" | "sale" | "adjustment") => 
                    transactionForm.setValue("transactionType", value)
                  }
                >
                  <SelectTrigger className="focus:ring-2 focus:ring-primary">
                    <SelectValue placeholder="Select transaction type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="purchase">Purchase (Stock In)</SelectItem>
                    <SelectItem value="sale">Sale (Stock Out)</SelectItem>
                    <SelectItem value="adjustment">Adjustment</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    {...transactionForm.register("quantity", { valueAsNumber: true })}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rate">Rate per unit</Label>
                  <Input
                    id="rate"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...transactionForm.register("rate")}
                    className="focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  placeholder="Transaction notes (optional)"
                  {...transactionForm.register("notes")}
                  className="focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetTransactionForm}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-primary text-white hover:bg-primary/90"
                  disabled={transactionMutation.isPending}
                >
                  {transactionMutation.isPending ? (
                    "Recording..."
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Record Transaction
                    </>
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
