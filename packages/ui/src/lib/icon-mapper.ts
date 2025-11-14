import {
  Activity,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  BarChart3,
  Calendar,
  Clock,
  Crown,
  Database,
  Factory,
  FileText,
  Globe,
  Home,
  Package,
  Settings,
  TrendingUp,
  TrendingDown,
  Users,
  Zap,
  Scale,
  PackageSearch,
  Timer,
  Hourglass,
  Trophy,
  Brain,
  Eye,
  Download,
  Copy,
  // Supply Chain & Forecasting Icons
  Truck,
  Ship,
  Warehouse,
  ShoppingCart,
  Target,
  CheckCircle,
  AlertTriangle,
  BarChart,
  PieChart,
  LineChart,
  Layers,
  Boxes,
  ShoppingBag,
  Store,
  MapPin,
  Anchor,
  Waves,
  // Add more icons as needed
} from "lucide-react";

export interface IconConfig {
  name: string;
  position?:
    | "top-left"
    | "top-right"
    | "bottom-left"
    | "bottom-right"
    | "center";
  size?: number;
  color?: string;
}

export const iconMap: Record<string, React.ComponentType<any>> = {
  activity: Activity,
  alertCircle: AlertCircle,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  barChart3: BarChart3,
  calendar: Calendar,
  clock: Clock,
  crown: Crown,
  database: Database,
  factory: Factory,
  fileText: FileText,
  globe: Globe,
  home: Home,
  package: Package,
  settings: Settings,
  trendingUp: TrendingUp,
  trendingDown: TrendingDown,
  users: Users,
  zap: Zap,
  scale: Scale,
  packageSearch: PackageSearch,
  timer: Timer,
  hourglass: Hourglass,
  trophy: Trophy,
  brain: Brain,
  eye: Eye,
  download: Download,
  copy: Copy,
  // Supply Chain & Forecasting Icons
  truck: Truck,
  ship: Ship,
  warehouse: Warehouse,
  shoppingCart: ShoppingCart,
  target: Target,
  checkCircle: CheckCircle,
  alertTriangle: AlertTriangle,
  barChart: BarChart,
  pieChart: PieChart,
  lineChart: LineChart,
  layers: Layers,
  boxes: Boxes,
  shoppingBag: ShoppingBag,
  store: Store,
  mapPin: MapPin,
  anchor: Anchor,
  waves: Waves,
  // Metric-specific aliases
  wos: Clock, // Weeks of Supply
  inventory: Warehouse,
  orders: ShoppingCart,
  receipts: Truck,
  planning: Target,
  walmart: Store,
  suppliers: Truck,
  water: Ship,
  shipping: Anchor,
  accuracy: Target,
  error: AlertTriangle,
  success: CheckCircle,
};

export const getIconComponent = (
  iconName: string
): React.ComponentType<any> | null => {
  return iconMap[iconName] || null;
};

export const getIconPositionClasses = (
  position: string = "top-right"
): string => {
  const positionClasses = {
    "top-left": "absolute top-2 left-2",
    "top-right": "absolute top-2 right-2",
    "bottom-left": "absolute bottom-2 left-2",
    "bottom-right": "absolute bottom-2 right-2",
    center:
      "absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2",
  };

  return (
    positionClasses[position as keyof typeof positionClasses] ||
    positionClasses["top-right"]
  );
};
