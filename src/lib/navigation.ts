const paths: Record<string, string> = {
  dashboard: '/dashboard',
  inventory: '/inventory',
  clients: '/clients',
  vendors: '/vendors',
  'customer-pos': '/sales-orders',
  'vendor-pos': '/purchase-orders',
  payments: '/payments',
};

export interface AppRoute {
  page: string;
  poId: string | null;
  create: boolean;
}

export function readRoute(): AppRoute {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  const print = path.match(/^\/purchase-orders\/([^/]+)\/print$/);
  if (print) {
    try {
      return { page: 'vendor-pos-print', poId: decodeURIComponent(print[1]), create: false };
    } catch {
      return { page: 'vendor-pos', poId: null, create: false };
    }
  }
  const page = Object.keys(paths).find(key => paths[key] === path) || 'dashboard';
  return { page, poId: null, create: false };
}

export function routePath(page: string, poId: string | null = null): string {
  if (page === 'vendor-pos-print' && poId) {
    return '/purchase-orders/' + encodeURIComponent(poId) + '/print';
  }
  return paths[page] || paths.dashboard;
}
