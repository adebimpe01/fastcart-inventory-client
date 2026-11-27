export interface StoreRow {
  id: string; name: string; isMain: boolean; active: boolean; location: string | null;
  manager: { id: string; fullName: string } | null; employeeCount: number; revenue: number;
}
export interface ManagerOption { id: string; fullName: string; role: string }
