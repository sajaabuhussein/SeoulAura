export interface NavItem {
  readonly label: string;
  readonly to: string;
  /** Pathname that marks the item as the current page; `undefined` = never current. */
  readonly current?: string;
}

/** Main navigation, shown as a row in the header and as a list in the phone menu. */
export const NAV: readonly NavItem[] = [
  { label: 'SHOP', to: '/shop', current: '/shop' },
  { label: 'BRANDS', to: '/brands', current: '/brands' },
  { label: 'BEST SELLERS', to: '/best-sellers', current: '/best-sellers' },
  { label: 'NEW', to: '/new', current: '/new' },
  { label: 'SKIN QUIZ', to: '/#quiz' },
  { label: 'ABOUT', to: '/about', current: '/about' },
];

/** Whether `item` is the page at `pathname`. Static hosting serves /shop/ with a trailing slash; it counts as /shop. */
export function isCurrentPage(item: NavItem, pathname: string): boolean {
  return item.current !== undefined && item.current === pathname.replace(/\/+$/, '');
}
