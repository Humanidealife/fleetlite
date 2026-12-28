export type NiveauAlerte = 'Information' | 'Vigilance' | 'Critique';

export type NatureCout = 'Carburant' | 'Entretien' | 'Pneumatiques' | 'Assurance' | 'Sinistre';

export interface Vehicule {
  id: string;
  immatriculation: string;
  designation: string;
  marque: string;
  modele: string;
  motorisation: string;
  dateMiseEnCirculation: string; // 'yyyy-MM-dd' : un DateOnly arrive en chaîne
}

export interface Alerte {
  code: string;
  niveau: NiveauAlerte;
  message: string;
}

export interface AlerteVehicule extends Alerte {
  vehiculeId: string;
  immatriculation: string;
  designation: string;
}

export interface SyntheseTco {
  vehiculeId: string;
  immatriculation: string;
  designation: string;
  loueur: string;
  dateDebutContrat: string;
  dateFinContrat: string;
  moisFactures: number;
  loyersEchus: number;
  coutsEngages: number;
  total: number;
  coutParKilometre: number | null;
  kilometrageReleve: number;
  kilometrageContractuel: number;
  kilometrageProjeteFinContrat: number;
  ecartKilometrique: number;
  alertes: Alerte[];
}

export interface Page<T> {
  total: number;
  page: number;
  taille: number;
  elements: T[];
}

export interface CreationCout {
  date: string;
  nature: string;
  montant: number;
}

/** Corps d'erreur renvoyé par l'API : problem details, RFC 9457 (séance 2). */
export interface ProblemeValidation {
  title?: string;
  status?: number;
  errors?: Record<string, string[]>;
}
