export interface NavItem {
  id: string;
  label: string;
  href?: string;
  description?: string;
  disabled?: boolean;
  external?: boolean;
}

export type NavStatus = 'idle' | 'loading' | 'empty' | 'error';

export interface SpatialNavProps {
  items?: NavItem[];
  status?: NavStatus;
  onItemSelect?: (item: NavItem) => void;
  className?: string;
  'aria-label'?: string;
}
