/**
 * Browser-safe contracts shared by the data registration package and frontend.
 */
export type ExecutiveNoteCategory = 'Sales' | 'Operations' | 'Forecast' | 'Risk';

export interface ExecutiveNoteRecord {
  id: string;
  title: string;
  category: string;
  body?: string | null;
  resolved: boolean;
  createdAt: Date | string;
  owner_id: string;
}

export type UniversalAppSchema = {
  ExecutiveNote: ExecutiveNoteRecord;
};
