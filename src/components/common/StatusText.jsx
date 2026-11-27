import { getOrderStatusStyle } from '../../utils/formatters.js';

export default function StatusText({ status }) {
  const style = getOrderStatusStyle(status);
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${style.text}`}>
      <span className={`w-1.5 h-1.5 rounded-xs ${style.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}
