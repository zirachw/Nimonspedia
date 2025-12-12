import { Link } from 'react-router-dom';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export default function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav className="flex items-center gap-2 text-sm mb-4 max-[768px]:text-xs">
      {items.map((item, index) => {
        const isLast = index === items.length - 1;

        return (
          <div key={index} className="flex items-center gap-2">
            {item.href && !isLast ? (
              <Link
                to={item.href}
                className="text-primary hover:text-primary-dark transition-colors duration-300"
              >
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'text-gray-600' : 'text-gray-800'}>
                {item.label}
              </span>
            )}
            {!isLast && <span className="text-gray-400">›</span>}
          </div>
        );
      })}
    </nav>
  );
}
