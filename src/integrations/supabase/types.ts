export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17";
  };
  public: {
    Tables: {
      appels_serveur: {
        Row: {
          created_at: string;
          id: string;
          note: string | null;
          numero_table: number;
          restaurant_id: string;
          statut: string;
          traite_at: string | null;
          type: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          note?: string | null;
          numero_table: number;
          restaurant_id: string;
          statut?: string;
          traite_at?: string | null;
          type: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          note?: string | null;
          numero_table?: number;
          restaurant_id?: string;
          statut?: string;
          traite_at?: string | null;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "appels_serveur_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          nom: string;
          ordre: number;
          restaurant_id: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          nom: string;
          ordre?: number;
          restaurant_id: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          nom?: string;
          ordre?: number;
          restaurant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      commandes: {
        Row: {
          adresse_livraison: string | null;
          code_promo_utilise: string | null;
          created_at: string;
          fidelite_utilisee: boolean;
          frais_livraison_fdj: number;
          id: string;
          jeton_suivi: string | null;
          mode_paiement: string;
          montant_paye_fdj: number;
          nom_client: string | null;
          note: string | null;
          numero: number;
          numero_table: number;
          paiement_verifie_at: string | null;
          reference_paiement: string | null;
          remise_fdj: number;
          restaurant_id: string;
          servie_at: string | null;
          statut: string;
          statut_paiement: string;
          telephone_client: string | null;
          telephone_paiement: string | null;
          total_fdj: number;
          type_commande: string;
        };
        Insert: {
          adresse_livraison?: string | null;
          code_promo_utilise?: string | null;
          created_at?: string;
          fidelite_utilisee?: boolean;
          frais_livraison_fdj?: number;
          id?: string;
          jeton_suivi?: string | null;
          mode_paiement?: string;
          montant_paye_fdj?: number;
          nom_client?: string | null;
          note?: string | null;
          numero?: number;
          numero_table: number;
          paiement_verifie_at?: string | null;
          reference_paiement?: string | null;
          remise_fdj?: number;
          restaurant_id: string;
          servie_at?: string | null;
          statut?: string;
          statut_paiement?: string;
          telephone_client?: string | null;
          telephone_paiement?: string | null;
          total_fdj?: number;
          type_commande?: string;
        };
        Update: {
          adresse_livraison?: string | null;
          code_promo_utilise?: string | null;
          created_at?: string;
          fidelite_utilisee?: boolean;
          frais_livraison_fdj?: number;
          id?: string;
          jeton_suivi?: string | null;
          mode_paiement?: string;
          montant_paye_fdj?: number;
          nom_client?: string | null;
          note?: string | null;
          numero?: number;
          numero_table?: number;
          paiement_verifie_at?: string | null;
          reference_paiement?: string | null;
          remise_fdj?: number;
          restaurant_id?: string;
          servie_at?: string | null;
          statut?: string;
          statut_paiement?: string;
          telephone_client?: string | null;
          telephone_paiement?: string | null;
          total_fdj?: number;
          type_commande?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commandes_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      codes_promo: {
        Row: {
          actif: boolean;
          code: string;
          created_at: string;
          date_fin: string | null;
          id: string;
          max_utilisations: number | null;
          minimum_commande_fdj: number;
          restaurant_id: string;
          type_remise: string;
          utilisations_actuelles: number;
          valeur_remise: number;
        };
        Insert: {
          actif?: boolean;
          code: string;
          created_at?: string;
          date_fin?: string | null;
          id?: string;
          max_utilisations?: number | null;
          minimum_commande_fdj?: number;
          restaurant_id: string;
          type_remise: string;
          utilisations_actuelles?: number;
          valeur_remise: number;
        };
        Update: {
          actif?: boolean;
          code?: string;
          created_at?: string;
          date_fin?: string | null;
          id?: string;
          max_utilisations?: number | null;
          minimum_commande_fdj?: number;
          restaurant_id?: string;
          type_remise?: string;
          utilisations_actuelles?: number;
          valeur_remise?: number;
        };
        Relationships: [
          {
            foreignKeyName: "codes_promo_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      demandes_abonnement: {
        Row: {
          created_at: string;
          created_by: string | null;
          cycle: string;
          forfait: string;
          id: string;
          mode_paiement: string;
          montant_fdj: number;
          note_admin: string | null;
          reference_paiement: string | null;
          restaurant_id: string;
          statut: string;
          telephone_paiement: string | null;
          traite_at: string | null;
          traite_par: string | null;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          cycle: string;
          forfait: string;
          id?: string;
          mode_paiement: string;
          montant_fdj: number;
          note_admin?: string | null;
          reference_paiement?: string | null;
          restaurant_id: string;
          statut?: string;
          telephone_paiement?: string | null;
          traite_at?: string | null;
          traite_par?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          cycle?: string;
          forfait?: string;
          id?: string;
          mode_paiement?: string;
          montant_fdj?: number;
          note_admin?: string | null;
          reference_paiement?: string | null;
          restaurant_id?: string;
          statut?: string;
          telephone_paiement?: string | null;
          traite_at?: string | null;
          traite_par?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "demandes_abonnement_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      fidelite_clients: {
        Row: {
          created_at: string;
          derniere_commande_at: string | null;
          id: string;
          nb_commandes: number;
          recompenses_disponibles: number;
          recompenses_utilisees: number;
          restaurant_id: string;
          telephone: string;
          total_depense_fdj: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          derniere_commande_at?: string | null;
          id?: string;
          nb_commandes?: number;
          recompenses_disponibles?: number;
          recompenses_utilisees?: number;
          restaurant_id: string;
          telephone: string;
          total_depense_fdj?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          derniere_commande_at?: string | null;
          id?: string;
          nb_commandes?: number;
          recompenses_disponibles?: number;
          recompenses_utilisees?: number;
          restaurant_id?: string;
          telephone?: string;
          total_depense_fdj?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fidelite_clients_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      journal_equipe: {
        Row: {
          acteur_id: string | null;
          action: string;
          created_at: string;
          details: string | null;
          id: string;
          restaurant_id: string;
          user_id: string | null;
        };
        Insert: {
          acteur_id?: string | null;
          action: string;
          created_at?: string;
          details?: string | null;
          id?: string;
          restaurant_id: string;
          user_id?: string | null;
        };
        Update: {
          acteur_id?: string | null;
          action?: string;
          created_at?: string;
          details?: string | null;
          id?: string;
          restaurant_id?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "journal_equipe_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      lignes_commande: {
        Row: {
          commande_id: string;
          created_at: string;
          id: string;
          jeton_suivi: string | null;
          nom_plat: string;
          options_choisies: Json | null;
          plat_id: string | null;
          prix_unitaire_fdj: number;
          quantite: number;
          restaurant_id: string;
        };
        Insert: {
          commande_id: string;
          created_at?: string;
          id?: string;
          jeton_suivi?: string | null;
          nom_plat: string;
          options_choisies?: Json | null;
          plat_id?: string | null;
          prix_unitaire_fdj?: number;
          quantite?: number;
          restaurant_id: string;
        };
        Update: {
          commande_id?: string;
          created_at?: string;
          id?: string;
          jeton_suivi?: string | null;
          nom_plat?: string;
          options_choisies?: Json | null;
          plat_id?: string | null;
          prix_unitaire_fdj?: number;
          quantite?: number;
          restaurant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lignes_commande_commande_id_fkey";
            columns: ["commande_id"];
            isOneToOne: false;
            referencedRelation: "commandes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lignes_commande_plat_id_fkey";
            columns: ["plat_id"];
            isOneToOne: false;
            referencedRelation: "plats";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lignes_commande_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      offres: {
        Row: {
          actif: boolean;
          badge: string;
          created_at: string;
          date_debut: string;
          date_fin: string;
          description: string | null;
          id: string;
          restaurant_id: string;
          titre: string;
        };
        Insert: {
          actif?: boolean;
          badge?: string;
          created_at?: string;
          date_debut?: string;
          date_fin: string;
          description?: string | null;
          id?: string;
          restaurant_id: string;
          titre: string;
        };
        Update: {
          actif?: boolean;
          badge?: string;
          created_at?: string;
          date_debut?: string;
          date_fin?: string;
          description?: string | null;
          id?: string;
          restaurant_id?: string;
          titre?: string;
        };
        Relationships: [
          {
            foreignKeyName: "offres_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      paiements: {
        Row: {
          commande_id: string;
          created_at: string;
          fournisseur: string;
          id: string;
          message: string | null;
          montant_fdj: number;
          reference: string;
          restaurant_id: string;
          statut: string;
          telephone: string | null;
        };
        Insert: {
          commande_id: string;
          created_at?: string;
          fournisseur?: string;
          id?: string;
          message?: string | null;
          montant_fdj?: number;
          reference: string;
          restaurant_id: string;
          statut?: string;
          telephone?: string | null;
        };
        Update: {
          commande_id?: string;
          created_at?: string;
          fournisseur?: string;
          id?: string;
          message?: string | null;
          montant_fdj?: number;
          reference?: string;
          restaurant_id?: string;
          statut?: string;
          telephone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "paiements_commande_id_fkey";
            columns: ["commande_id"];
            isOneToOne: false;
            referencedRelation: "commandes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "paiements_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      paiements_addition: {
        Row: {
          commande_id: string;
          created_at: string;
          id: string;
          mode_paiement: string;
          montant_fdj: number;
          payeur_label: string | null;
          reference: string | null;
          restaurant_id: string;
        };
        Insert: {
          commande_id: string;
          created_at?: string;
          id?: string;
          mode_paiement: string;
          montant_fdj: number;
          payeur_label?: string | null;
          reference?: string | null;
          restaurant_id: string;
        };
        Update: {
          commande_id?: string;
          created_at?: string;
          id?: string;
          mode_paiement?: string;
          montant_fdj?: number;
          payeur_label?: string | null;
          reference?: string | null;
          restaurant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "paiements_addition_commande_id_fkey";
            columns: ["commande_id"];
            isOneToOne: false;
            referencedRelation: "commandes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "paiements_addition_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      plats: {
        Row: {
          categorie_id: string;
          created_at: string;
          description: string | null;
          disponible: boolean;
          id: string;
          image_url: string | null;
          nom: string;
          options_config: Json | null;
          ordre: number;
          prix_fdj: number;
          restaurant_id: string;
          stock_portions: number | null;
        };
        Insert: {
          categorie_id: string;
          created_at?: string;
          description?: string | null;
          disponible?: boolean;
          id?: string;
          image_url?: string | null;
          nom: string;
          options_config?: Json | null;
          ordre?: number;
          prix_fdj?: number;
          restaurant_id: string;
          stock_portions?: number | null;
        };
        Update: {
          categorie_id?: string;
          created_at?: string;
          description?: string | null;
          disponible?: boolean;
          id?: string;
          image_url?: string | null;
          nom?: string;
          options_config?: Json | null;
          ordre?: number;
          prix_fdj?: number;
          restaurant_id?: string;
          stock_portions?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "plats_categorie_id_fkey";
            columns: ["categorie_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "plats_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          actif: boolean;
          approuve_par_gerant: boolean;
          created_at: string;
          id: string;
          nom_complet: string;
          restaurant_id: string | null;
          role: Database["public"]["Enums"]["app_role"];
          telephone: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          actif?: boolean;
          approuve_par_gerant?: boolean;
          created_at?: string;
          id?: string;
          nom_complet?: string;
          restaurant_id?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
          telephone?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          actif?: boolean;
          approuve_par_gerant?: boolean;
          created_at?: string;
          id?: string;
          nom_complet?: string;
          restaurant_id?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
          telephone?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_restaurant_id_fkey";
            columns: ["restaurant_id"];
            isOneToOne: false;
            referencedRelation: "restaurants";
            referencedColumns: ["id"];
          },
        ];
      };
      restaurants: {
        Row: {
          abonnement_expire_le: string | null;
          adresse: string | null;
          boutique_active: boolean;
          comptes_paiement: Json;
          created_at: string;
          cycle_abonnement: string | null;
          description: string | null;
          fidelite_active: boolean;
          fidelite_seuil_commandes: number;
          fidelite_type_remise: string;
          fidelite_valeur_remise: number;
          forfait: string;
          frais_livraison_fdj: number;
          heure_fermeture: string | null;
          heure_ouverture: string | null;
          horaires: string | null;
          horaires_auto: boolean;
          id: string;
          jours_fermes: number[];
          livraison_active: boolean;
          logo_url: string | null;
          nom: string;
          photo_url: string | null;
          slug: string;
          statut_abonnement: string;
          telephone: string | null;
          updated_at: string;
        };
        Insert: {
          abonnement_expire_le?: string | null;
          adresse?: string | null;
          boutique_active?: boolean;
          comptes_paiement?: Json;
          created_at?: string;
          cycle_abonnement?: string | null;
          description?: string | null;
          fidelite_active?: boolean;
          fidelite_seuil_commandes?: number;
          fidelite_type_remise?: string;
          fidelite_valeur_remise?: number;
          forfait?: string;
          frais_livraison_fdj?: number;
          heure_fermeture?: string | null;
          heure_ouverture?: string | null;
          horaires?: string | null;
          horaires_auto?: boolean;
          id?: string;
          jours_fermes?: number[];
          livraison_active?: boolean;
          logo_url?: string | null;
          nom: string;
          photo_url?: string | null;
          slug: string;
          statut_abonnement?: string;
          telephone?: string | null;
          updated_at?: string;
        };
        Update: {
          abonnement_expire_le?: string | null;
          adresse?: string | null;
          boutique_active?: boolean;
          comptes_paiement?: Json;
          created_at?: string;
          cycle_abonnement?: string | null;
          description?: string | null;
          fidelite_active?: boolean;
          fidelite_seuil_commandes?: number;
          fidelite_type_remise?: string;
          fidelite_valeur_remise?: number;
          forfait?: string;
          frais_livraison_fdj?: number;
          heure_fermeture?: string | null;
          heure_ouverture?: string | null;
          horaires?: string | null;
          horaires_auto?: boolean;
          id?: string;
          jours_fermes?: number[];
          livraison_active?: boolean;
          logo_url?: string | null;
          nom?: string;
          photo_url?: string | null;
          slug?: string;
          statut_abonnement?: string;
          telephone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      basculer_statut_employe: {
        Args: { p_actif: boolean; p_user_id: string };
        Returns: Json;
      };
      commande_ouverte_pour_ajout: {
        Args: { _commande_id: string; _jeton: string; _restaurant_id: string };
        Returns: boolean;
      };
      consulter_fidelite_client: {
        Args: { p_restaurant_id: string; p_telephone: string };
        Returns: Json;
      };
      definir_pin_employe: {
        Args: { p_pin: string; p_user_id: string };
        Returns: Json;
      };
      get_auth_restaurant_id: { Args: never; Returns: string };
      has_role: {
        Args: { _role: Database["public"]["Enums"]["app_role"] };
        Returns: boolean;
      };
      is_super_admin: { Args: never; Returns: boolean };
      suivi_commandes: {
        Args: { _suivis: Json };
        Returns: {
          created_at: string;
          frais_livraison_fdj: number;
          id: string;
          mode_paiement: string;
          numero: number;
          numero_table: number;
          restaurant_id: string;
          servie_at: string;
          statut: string;
          statut_paiement: string;
          total_fdj: number;
          type_commande: string;
        }[];
      };
      valider_code_promo: {
        Args: { p_code: string; p_restaurant_id: string; p_sous_total: number };
        Returns: Json;
      };
      valider_demande_abonnement: {
        Args: { p_decision: string; p_demande_id: string; p_note?: string | null };
        Returns: Json;
      };
      verifier_pin_employe: {
        Args: { p_pin: string; p_restaurant_id: string };
        Returns: Json;
      };
    };
    Enums: {
      app_role: "SUPER_ADMIN" | "ADMIN_RESTAURANT" | "SERVEUR" | "CUISINE" | "CAISSIER";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["SUPER_ADMIN", "ADMIN_RESTAURANT", "SERVEUR", "CUISINE", "CAISSIER"],
    },
  },
} as const;
