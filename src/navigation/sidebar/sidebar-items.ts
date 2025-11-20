import {
  ShoppingBag,
  Forklift,
  Mail,
  MessageSquare,
  Calendar,
  Kanban,
  ReceiptText,
  Users,
  Lock,
  Fingerprint,
  SquareArrowUpRight,
  LayoutDashboard,
  ChartBar,
  Banknote,
  Gauge,
  GraduationCap,
  type LucideIcon,
  Pen,
  Calendar1Icon,
  ImageIcon,
  Folder,
} from "lucide-react";

export interface NavSubItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavMainItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  subItems?: NavSubItem[];
  comingSoon?: boolean;
  newTab?: boolean;
  isNew?: boolean;
}

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "Dashboard",
    items: [
      {
        title: "Overview",
        url: "/admin/overview",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    id: 2,
    label: "Content",
    items: [
      {
        title: "Posts",
        url: "/admin/posts",
        icon: Pen,
        comingSoon: false,
      },
      {
        title: "Categories",
        url: "/admin/categories",
        icon: Folder,
        comingSoon: false,
      },
      {
        title: "Events",
        url: "/admin/coming-soon",
        icon: Calendar1Icon,
        comingSoon: true,
      },
      {
        title: "Gallery",
        url: "/admin/coming-soon",
        icon: ImageIcon,
        comingSoon: true,
      },
    ],
  },
  {
    id: 3,
    label: "Users Management",
    items: [
      {
        title: "Users",
        url: "/admin/users",
        icon: Users,
        comingSoon: false,
      },
      {
        title: "Register",
        url: "/admin/users/register",
        icon: Users,
        comingSoon: false,
      },
    ],
  },
  {
    id: 4,
    label: "Misc",
    items: [
      {
        title: "File Manager",
        url: "/admin/file-manager",
        icon: Folder,
      },
    ],
  },
];
