import { AppSettings } from '../types';

export const formatDate = (dateStr: string | undefined, settings: AppSettings) => {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  if (settings.dateFormat === 'MM/DD/YYYY') {
    return `${mm}/${dd}/${date.getFullYear()}`;
  }
  return `${dd}/${mm}/${date.getFullYear()}`;
};
