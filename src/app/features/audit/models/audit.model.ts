export interface AuditTrail {
  id?: string;
  dateAction?: string; // ISO DateTime string
  username?: string;
  adresseIp?: string;
  action?: string;     // CREATE, UPDATE, CANCEL, DELETE, IMPORT, VALIDATE, SUSPEND, REACTIVATE
  entite?: string;     // Paiement, Parcelle, DossierSouscription, Souscripteur, CompteFondation, User
  entityId?: string;   // UUID de l'entité ciblée
  etatAvant?: string;  // Chaîne JSON sérialisée Jackson (état d'origine avant modification)
  etatApres?: string;  // Chaîne JSON sérialisée Jackson (état final après modification)
  resultat?: string;   // SUCCESS, FAILURE
}

export interface PageableObject {
  offset?: number;
  pageNumber?: number;
  pageSize?: number;
  paged?: boolean;
  unpaged?: boolean;
}

export interface SortObject {
  empty?: boolean;
  sorted?: boolean;
  unsorted?: boolean;
}

export interface PageAuditTrail {
  content: AuditTrail[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
  numberOfElements?: number;
  first?: boolean;
  last?: boolean;
  empty?: boolean;
  sort?: SortObject;
  pageable?: PageableObject;
}

export interface ApiResponsePageAuditTrail {
  data?: PageAuditTrail;
  message?: string;
  status?: number;
  code?: string;
  timestamp?: string;
  path?: string;
  errors?: Record<string, any>;
}